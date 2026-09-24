import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ClipboardList, CircleDollarSign, Pencil, Plus, RefreshCw, Settings, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
const money = (value) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value)
const productPhoto = '/branding/chimiloco.png'
const whatsappUrl = 'https://wa.me/573154743003?text=Hola%20Chimi%20Loco%2C%20quiero%20hacer%20un%20pedido.'

function App() {
  const [view, setView] = useState('home')
  const [adminPassword, setAdminPassword] = useState('')
  const [showPasswordDialog, setShowPasswordDialog] = useState(false)
  const [showPriceDialog, setShowPriceDialog] = useState(false)
  const [editingOrder, setEditingOrder] = useState(null)
  const [editForm, setEditForm] = useState({ customerName: '', quantity: 1 })
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [notice, setNotice] = useState('')
  const [productForm, setProductForm] = useState({ name: 'Chimichurri clásico', price: '', stock: 0 })
  const [orderForm, setOrderForm] = useState({ customerName: '', productId: '', quantity: 1 })

  const loadData = async () => {
    const [productsResponse, ordersResponse] = await Promise.all([fetch(`${apiUrl}/products`), fetch(`${apiUrl}/orders` )])
    const nextProducts = await productsResponse.json()
    setProducts(nextProducts)
    setOrderForm((current) => ({ ...current, productId: current.productId || String(nextProducts[0]?.id || '') }))
    setOrders(await ordersResponse.json())
  }

  useEffect(() => { loadData().catch(() => setNotice('No se pudo conectar con el servidor.')) }, [])
  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timeout)
  }, [notice])
  const pending = orders.filter((order) => order.status === 'pending')
  const delivered = orders.filter((order) => order.status === 'delivered')
  const revenue = orders.reduce((total, order) => total + order.total, 0)

  const submitProduct = async (event) => {
    event.preventDefault()
    const productId = products[0]?.id
    const response = await fetch(`${apiUrl}/products/${productId}/price`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ price: productForm.price }) })
    const data = await response.json()
    if (!response.ok) return setNotice(data.error)
    setProductForm((current) => ({ ...current, price: '' }))
    setNotice('Precio actualizado')
    await loadData()
  }

  const submitOrder = async (event) => {
    event.preventDefault()
    const response = await fetch(`${apiUrl}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...orderForm, productId: orderForm.productId || products[0]?.id }) })
    const data = await response.json()
    if (!response.ok) return setNotice(data.error)
    setOrderForm((current) => ({ ...current, customerName: '', quantity: 1 }))
    setNotice('Pedido registrado')
    await loadData()
  }

  const updateStatus = async (id, status) => {
    const response = await fetch(`${apiUrl}/orders/${id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    const data = await response.json()
    if (!response.ok) return setNotice(data.error)
    setNotice(status === 'delivered' ? 'Pedido marcado como entregado' : 'Pedido devuelto a proceso')
    await loadData()
  }

  const editOrder = (order) => {
    setEditingOrder(order)
    setEditForm({ customerName: order.customerName, quantity: order.quantity })
  }

  const submitOrderEdit = async (event) => {
    event.preventDefault()
    const response = await fetch(`${apiUrl}/orders/${editingOrder.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) })
    const data = response.status === 204 ? null : await response.json()
    if (!response.ok) return setNotice(data?.error || 'No se pudo editar el pedido.')
    setEditingOrder(null)
    setNotice('Pedido actualizado')
    await loadData()
  }

  const updatePayment = async (id, paid) => {
    const response = await fetch(`${apiUrl}/orders/${id}/payment`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paid }) })
    const data = await response.json()
    if (!response.ok) return setNotice(data.error || 'No se pudo actualizar el pago.')
    setNotice(paid ? 'Pedido marcado como pagado' : 'Pedido marcado como pendiente de pago')
    await loadData()
  }
  const deleteOrder = async (id) => {
    if (!window.confirm('¿Quieres eliminar este pedido? El inventario será devuelto.')) return
    const response = await fetch(`${apiUrl}/orders/${id}`, { method: 'DELETE' })
    if (!response.ok) {
      const data = await response.json()
      return setNotice(data.error)
    }
    setNotice('Pedido eliminado')
    await loadData()
  }

  const requestAdminAccess = () => { setAdminPassword(''); setShowPasswordDialog(true) }
  const validateAdminAccess = (event) => {
    event.preventDefault()
    if (adminPassword !== 'angela123') return setNotice('Contraseña incorrecta')
    setShowPasswordDialog(false)
    setAdminPassword('')
    setView('admin')
  }

  const openPriceSettings = () => {
    setProductForm((current) => ({ ...current, price: String(products[0]?.price || '') }))
    setShowPriceDialog(true)
  }

  return (
    <div className="app-shell">
      <header className={`topbar ${view === 'home' ? 'topbar-over-banner' : ''}`}>
        <button className="brand" onClick={() => setView('home')}><img src={view === 'home' ? '/branding/logoBlanco.png' : '/branding/logo.png'} alt="Chimi Loco" /></button>
        <nav><button className={view === 'home' ? 'nav-active catalog-nav' : 'catalog-nav'} onClick={() => setView('home')} title="Catálogo">Catálogo</button><button className={view === 'admin' ? 'nav-active' : ''} onClick={requestAdminAccess} title="Administración"><ClipboardList size={16} /><span>Administración</span></button></nav>
      </header>
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Cerrar aviso"><X size={16} /></button></div>}
      {showPasswordDialog && <div className="password-backdrop" role="presentation" onClick={() => setShowPasswordDialog(false)}><section className="password-dialog" role="dialog" aria-modal="true" aria-labelledby="password-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setShowPasswordDialog(false)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Área privada</p><h2 id="password-title">Entrar a administración</h2><p>Ingresa la contraseña para gestionar tus pedidos e inventario.</p><form onSubmit={validateAdminAccess}><label htmlFor="admin-password">Contraseña<input id="admin-password" type="password" autoFocus value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} placeholder="Escribe tu contraseña" /></label><button className="primary-button" type="submit">Continuar <ArrowRight size={16} /></button></form></section></div>}
      {showPriceDialog && <div className="password-backdrop" role="presentation" onClick={() => setShowPriceDialog(false)}><section className="password-dialog price-dialog" role="dialog" aria-modal="true" aria-labelledby="price-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setShowPriceDialog(false)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Configuración</p><h2 id="price-title">Ajustar precio</h2><p>Cambia el valor actual del producto.</p><form onSubmit={async (event) => { await submitProduct(event); setShowPriceDialog(false) }}><label htmlFor="dialog-price">Nuevo precio<input id="dialog-price" required min="0" type="number" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} placeholder="12000" /></label><button className="primary-button" type="submit">Guardar precio <Check size={17} /></button></form></section></div>}
      {editingOrder && <div className="password-backdrop" role="presentation" onClick={() => setEditingOrder(null)}><section className="password-dialog edit-order-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-order-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setEditingOrder(null)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Pedido #{editingOrder.id}</p><h2 id="edit-order-title">Editar pedido</h2><p>Actualiza el nombre o la cantidad de productos.</p><form onSubmit={submitOrderEdit}><label htmlFor="edit-customer">Nombre de la persona<input id="edit-customer" required minLength="2" value={editForm.customerName} onChange={(event) => setEditForm({ ...editForm, customerName: event.target.value })} /></label><label htmlFor="edit-quantity">Número de productos<input id="edit-quantity" required min="1" max="100000" type="number" value={editForm.quantity} onChange={(event) => setEditForm({ ...editForm, quantity: event.target.value })} /></label><div className="edit-dialog-actions"><button className="secondary-button" type="button" onClick={() => setEditingOrder(null)}>Cancelar</button><button className="primary-button" type="submit">Guardar cambios <Check size={17} /></button></div></form></section></div>}

      {view === 'home' ? <main>
        <section className="top-banner"><img src="/branding/banner.png" alt="Frasco de chimichurri Chimi Loco" /><div className="banner-shade"></div><div className="banner-copy"><p className="banner-kicker">Chimichurri artesanal</p><h1>Más que una salsa,<br /><em>es una experiencia.</em></h1><p>El sabor fresco y casero que transforma cada comida.</p><button className="banner-button" onClick={() => document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' })}>Conoce nuestro sabor <ArrowRight size={16} /></button></div><div className="banner-scroll"><span>Descubre el sabor de casa</span><ArrowRight size={15} /></div></section>
        <section className="hero-section"><div className="hero-copy"><p className="eyebrow"><Sparkles size={15} /> Más que una salsa, es una experiencia</p><h1>El sabor verde que <em>se queda contigo.</em></h1><p className="hero-text">Fresco, casero y delicioso. Un chimichurri artesanal que transforma carnes, arepas, empanadas y cada comida especial.</p><button className="primary-button" onClick={() => document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' })}>Conocer el producto <ArrowRight size={17} /></button><div className="contact-note"><span>Pedidos por WhatsApp</span><strong>315 474 3003</strong></div></div><div className="hero-product"><div className="gold-disc"></div><div className="product-frame"><img src={productPhoto} alt="Frasco de Chimichurri Chimi Loco" /></div><p>Chimichurri clásico · 250 g</p></div></section>
        <section id="catalogo" className="catalog-section"><div className="section-heading"><div><p className="eyebrow">Ingredientes de la casa</p><h2>El sabor nace de lo natural.</h2><p className="ingredients-intro">Una mezcla fresca y equilibrada de cebolla de huevo, cebolla larga, perejil, cilantro, ajo, aceite y vinagre.</p></div></div><div className="ingredients-list" aria-label="Ingredientes"><span>Cebolla de huevo</span><span>Cebolla larga</span><span>Perejil</span><span>Cilantro</span><span>Ajo</span><span>Aceite</span><span>Vinagre</span></div><div className="ingredients-story"><p className="ingredients-quote">“Lo sencillo, cuando se hace con cariño, sabe diferente.”</p><div><p>Picamos, mezclamos y dejamos que cada ingrediente encuentre su lugar. El resultado es una salsa fresca, casera y llena de carácter.</p><a className="ghost-button" href={whatsappUrl} target="_blank" rel="noreferrer">Hacer mi pedido <ArrowRight size={15} /></a></div></div></section>
        <section className="feature-section"><div className="feature-copy"><p className="eyebrow">La experiencia Chimi Loco</p><h2>El toque perfecto para tus platos.</h2><p>Una textura llena de hierbas, frescura y sabor casero. Hecho para compartir y disfrutar sin complicaciones.</p><div className="feature-points"><span>✓ Ingredientes naturales</span><span>✓ Sabor único</span><span>✓ Ideal para tus comidas</span></div></div><img src="/branding/img1.png" alt="Chimichurri fresco servido desde el frasco" /></section><section className="use-section"><div className="use-image"><img src="/branding/idealparacarnes.png" alt="Chimichurri sobre carne a la parrilla" /></div><div><p className="eyebrow">Para cada ocasión</p><h2>De la parrilla a tu mesa.</h2><p>Combínalo con carnes, pollo, pescado, verduras y mucho más. El sabor que convierte una receta cotidiana en una experiencia.</p><a className="ghost-button" href={whatsappUrl} target="_blank" rel="noreferrer">Hacer mi pedido <ArrowRight size={15} /></a></div></section>
      </main> : <main className="admin-page">
        <div className="admin-heading"><div><button className="back-button" onClick={() => setView('home')}><ArrowLeft size={15} /> Volver al catálogo</button><p className="eyebrow">Panel de control</p><h1>Buenos días, mamá.</h1><p>Todo lo importante de tu venta, en un solo lugar.</p></div><div className="admin-heading-actions"><button className="settings-button" onClick={openPriceSettings} title="Ajustar precio" aria-label="Ajustar precio"><Settings size={17} /></button><button className="refresh-button" onClick={() => loadData()}><RefreshCw size={16} /> Actualizar</button></div></div>
        <div className="stats-grid"><div className="stat-card"><span>Pedidos en proceso</span><strong>{pending.length}</strong><ClipboardList /></div><div className="stat-card"><span>Entregas completadas</span><strong>{delivered.length}</strong><Check /></div><div className="stat-card"><span>Ventas totales</span><strong>{money(revenue)}</strong><ShoppingBag /></div></div>
        <div className="admin-columns"><section className="panel"><div className="panel-heading"><div><p className="eyebrow">Nuevo movimiento</p><h2>Registrar pedido</h2></div><ClipboardList size={21} /></div><form onSubmit={submitOrder} className="form-grid"><label>Nombre de la persona<input required value={orderForm.customerName} onChange={(event) => setOrderForm({ ...orderForm, customerName: event.target.value })} placeholder="Ej. Valentina Gómez" /></label><label className="product-field">Producto<select required value={orderForm.productId} onChange={(event) => setOrderForm({ ...orderForm, productId: event.target.value })}><option value="">Selecciona un producto</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stock} disponibles</option>)}</select></label><label>Cantidad<input required min="1" type="number" value={orderForm.quantity} onChange={(event) => setOrderForm({ ...orderForm, quantity: event.target.value })} /></label><button className="primary-button" type="submit">Guardar pedido <Plus size={17} /></button></form></section><section className="panel"><div className="panel-heading"><div><p className="eyebrow">Configuración</p><h2>Ajustes de precio</h2></div><ShoppingBag size={21} /></div><form onSubmit={submitProduct} className="form-grid"><label className="hidden-field">Nombre<input value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></label><div className="split-fields"><label>Nuevo precio<input required min="0" type="number" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} placeholder="$ 12.000" /></label><label className="hidden-field">Stock<input value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label></div><button className="secondary-button" type="submit">Guardar precio <Check size={17} /></button></form></section></div>
        <section className="panel orders-panel"><div className="panel-heading"><div><p className="eyebrow">Seguimiento</p><h2>Pedidos recientes</h2></div><span className="order-count">{orders.length} registrados</span></div><div className="orders-table"><div className="table-row table-head"><span>Persona</span><span>Producto</span><span>Cant.</span><span>Total</span><span>Estado</span><span>Pago</span><span>Acciones</span></div>{orders.length === 0 ? <p className="empty-state">Aún no hay pedidos registrados.</p> : orders.map((order) => <div className="table-row" key={order.id}><strong>{order.customerName}</strong><span>{order.productName}</span><span>{order.quantity}</span><strong>{money(order.total)}</strong><span className={`status ${order.status}`}>{order.status === 'delivered' ? 'Entregado' : 'En proceso'}</span><span className={`status payment-status ${order.paid ? 'is-paid' : ''}`}>{order.paid ? 'Pagado' : 'No pagado'}</span><div className="order-actions"><button className={`icon-action payment-action ${order.paid ? 'is-paid' : ''}`} title={order.paid ? 'Marcar como no pagado' : 'Marcar como pagado'} aria-label={order.paid ? 'Marcar como no pagado' : 'Marcar como pagado'} onClick={() => updatePayment(order.id, !order.paid)}><CircleDollarSign size={15} /></button><button className="icon-action edit" title="Editar pedido" aria-label="Editar pedido" onClick={() => editOrder(order)}><Pencil size={15} /></button><button className="icon-action delete" title="Eliminar pedido" aria-label="Eliminar pedido" onClick={() => deleteOrder(order.id)}><Trash2 size={15} /></button><button className="status-button" onClick={() => updateStatus(order.id, order.status === 'delivered' ? 'pending' : 'delivered')}><Check size={14} /> <span>{order.status === 'delivered' ? 'Reabrir' : 'Entregar'}</span></button></div></div>)}</div></section>
      </main>}
      <footer><div className="footer-brand"><img src="/branding/logoBlanco.png" alt="Chimi Loco" /><span>Sabor de casa</span></div><span>© 2026</span></footer>
    </div>
  )
}

export default App

