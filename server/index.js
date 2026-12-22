import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { z } from 'zod'
import { getClient, initDatabase, rows, run } from './db.js'

const app = express()
const port = Number(process.env.PORT || 3000)
const allowedStatuses = ['pending', 'delivered']

app.use(cors())
app.use(express.json())

const productSchema = z.object({
  name: z.string().trim().min(2).max(80),
  price: z.coerce.number().min(0).max(100000),
  stock: z.coerce.number().int().min(0).max(100000),
})

const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive().max(100000),
})

function products() {
  return rows('SELECT id, name, price_cents / 100.0 AS price, stock, active FROM products WHERE active = 1 ORDER BY name')
}

function orders() {
  return rows(`
    SELECT orders.id, orders.customer_name AS customerName, orders.product_id AS productId,
      products.name AS productName, orders.quantity, orders.status, orders.paid, orders.created_at AS createdAt,
      (orders.quantity * products.price_cents) / 100.0 AS total
    FROM orders JOIN products ON products.id = orders.product_id
    ORDER BY orders.created_at DESC, orders.id DESC
  `)
}

function orderById(id) {
  return rows(`
    SELECT orders.id, orders.customer_name AS customerName, orders.product_id AS productId,
      products.name AS productName, orders.quantity, orders.status, orders.paid, orders.created_at AS createdAt,
      (orders.quantity * products.price_cents) / 100.0 AS total
    FROM orders JOIN products ON products.id = orders.product_id
    WHERE orders.id = ?
  `, [id]).then((result) => result[0])
}

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'chimiloco-api' }))
app.get('/api/products', async (_req, res) => res.json(await products()))
app.get('/api/orders', async (_req, res) => res.json(await orders()))

app.patch('/api/products/:id/price', async (req, res) => {
  const price = z.coerce.number().min(0).max(100000).safeParse(req.body?.price)
  if (!price.success) return res.status(400).json({ error: 'El precio no es válido.' })
  const product = (await rows('SELECT id FROM products WHERE id = ? AND active = 1', [req.params.id]))[0]
  if (!product) return res.status(404).json({ error: 'Producto no encontrado.' })
  await run('UPDATE products SET price_cents = ? WHERE id = ?', [Math.round(price.data * 100), product.id])
  res.json((await products()).find((item) => item.id === product.id))
})

app.post('/api/products', async (req, res) => {
  const parsed = productSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Revisa el nombre, precio y stock.' })
  const { name, price, stock } = parsed.data
  await run('INSERT INTO products (name, price_cents, stock) VALUES (?, ?, ?)', [name, Math.round(price * 100), stock])
  res.status(201).json((await products()).find((product) => product.name === name))
})

app.post('/api/orders', async (req, res) => {
  const parsed = orderSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Completa todos los datos del pedido.' })
  const { customerName, productId, quantity } = parsed.data
  const product = (await rows('SELECT id, stock FROM products WHERE id = ? AND active = 1', [productId]))[0]
  if (!product) return res.status(404).json({ error: 'El producto ya no está disponible.' })
  if (product.stock < quantity) return res.status(409).json({ error: `Solo quedan ${product.stock} unidades disponibles.` })

  const tx = await getClient().transaction('write')
  let orderId
  try {
    const inserted = await tx.execute({ sql: 'INSERT INTO orders (customer_name, product_id, quantity) VALUES (?, ?, ?)', args: [customerName, productId, quantity] })
    await tx.execute({ sql: 'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?', args: [quantity, productId, quantity] })
    await tx.commit()
    orderId = inserted.lastInsertRowid
  } catch (error) {
    await tx.rollback()
    return res.status(500).json({ error: 'No se pudo guardar el pedido.' })
  }
  const createdOrder = await orderById(orderId)
  if (!createdOrder) return res.status(500).json({ error: 'El pedido se guardó, pero no pudimos cargarlo.' })
  res.status(201).json(createdOrder)
})

app.patch('/api/orders/:id', async (req, res) => {
  const parsed = z.object({ customerName: z.string().trim().min(2).max(100), quantity: z.coerce.number().int().positive().max(100000) }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Revisa el nombre y la cantidad.' })
  const existing = (await rows('SELECT id, product_id AS productId, quantity FROM orders WHERE id = ?', [req.params.id]))[0]
  if (!existing) return res.status(404).json({ error: 'Pedido no encontrado.' })
  const difference = parsed.data.quantity - existing.quantity
  const product = (await rows('SELECT stock FROM products WHERE id = ?', [existing.productId]))[0]
  if (difference > 0 && product.stock < difference) return res.status(409).json({ error: `Solo quedan ${product.stock} unidades disponibles.` })

  const tx = await getClient().transaction('write')
  try {
    await tx.execute({ sql: 'UPDATE orders SET customer_name = ?, quantity = ? WHERE id = ?', args: [parsed.data.customerName, parsed.data.quantity, existing.id] })
    await tx.execute({ sql: 'UPDATE products SET stock = stock - ? WHERE id = ?', args: [difference, existing.productId] })
    await tx.commit()
    res.json(await orderById(existing.id))
  } catch (error) {
    await tx.rollback()
    res.status(500).json({ error: 'No se pudo editar el pedido.' })
  }
})

app.delete('/api/orders/:id', async (req, res) => {
  const existing = (await rows('SELECT id, product_id AS productId, quantity FROM orders WHERE id = ?', [req.params.id]))[0]
  if (!existing) return res.status(404).json({ error: 'Pedido no encontrado.' })

  const tx = await getClient().transaction('write')
  try {
    await tx.execute({ sql: 'DELETE FROM orders WHERE id = ?', args: [existing.id] })
    await tx.execute({ sql: 'UPDATE products SET stock = stock + ? WHERE id = ?', args: [existing.quantity, existing.productId] })
    await tx.commit()
    res.status(204).end()
  } catch (error) {
    await tx.rollback()
    res.status(500).json({ error: 'No se pudo eliminar el pedido.' })
  }
})

app.patch('/api/orders/:id/status', async (req, res) => {
  const status = req.body?.status
  if (!allowedStatuses.includes(status)) return res.status(400).json({ error: 'Estado no válido.' })
  const existing = (await rows('SELECT id, status, product_id AS productId, quantity FROM orders WHERE id = ?', [req.params.id]))[0]
  if (!existing) return res.status(404).json({ error: 'Pedido no encontrado.' })
  if (existing.status === status) return res.json(await orderById(existing.id))

  await run('UPDATE orders SET status = ? WHERE id = ?', [status, existing.id])
  res.json(await orderById(existing.id))
})

app.patch('/api/orders/:id/payment', async (req, res) => {
  const paid = req.body?.paid
  if (typeof paid !== 'boolean') return res.status(400).json({ error: 'Indica si el pedido está pagado.' })
  const existing = (await rows('SELECT id FROM orders WHERE id = ?', [req.params.id]))[0]
  if (!existing) return res.status(404).json({ error: 'Pedido no encontrado.' })
  await run('UPDATE orders SET paid = ? WHERE id = ?', [paid ? 1 : 0, existing.id])
  res.json(await orderById(existing.id))
})

await initDatabase()
app.listen(port, () => console.log(`Chimiloco API running on http://localhost:${port}`))
