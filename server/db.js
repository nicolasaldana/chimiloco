import { createClient } from '@libsql/client'

let client

export async function initDatabase() {
  const url = process.env.TURSO_DATABASE_URL
  const authToken = process.env.TURSO_AUTH_TOKEN

  if (!url) {
    throw new Error(
      'Falta TURSO_DATABASE_URL. Crea una base en Turso (turso db create chimiloco) y define TURSO_DATABASE_URL y TURSO_AUTH_TOKEN en tu .env.'
    )
  }

  client = createClient({ url, authToken })

  await client.executeMultiple(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered')),
      paid INTEGER NOT NULL DEFAULT 0 CHECK (paid IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `)

  const orderColumns = await client.execute('PRAGMA table_info(orders)')
  if (!orderColumns.rows.some((column) => column.name === 'paid')) {
    await client.execute('ALTER TABLE orders ADD COLUMN paid INTEGER NOT NULL DEFAULT 0')
  }

  const countResult = await client.execute('SELECT COUNT(*) AS total FROM products')
  const count = Number(countResult.rows[0]?.total ?? 0)
  if (count === 0) {
    await client.execute({
      sql: 'INSERT INTO products (name, price_cents, stock) VALUES (?, ?, ?)',
      args: ['Chimichurri clásico', 1200000, 24],
    })
    await client.execute({
      sql: 'INSERT INTO products (name, price_cents, stock) VALUES (?, ?, ?)',
      args: ['Chimichurri picante', 1200000, 15],
    })
  }
}

export function getClient() {
  if (!client) throw new Error('Database has not been initialized')
  return client
}

// Ejecuta un SELECT y devuelve un array de objetos planos { columna: valor }
export async function rows(sql, args = []) {
  const result = await client.execute({ sql, args })
  return result.rows.map((row) => Object.fromEntries(result.columns.map((column) => [column, row[column]])))
}

// Ejecuta un INSERT/UPDATE/DELETE suelto (sin transacción)
export async function run(sql, args = []) {
  return client.execute({ sql, args })
}
