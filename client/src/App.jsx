import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, Check, CircleAlert, ClipboardList, CircleDollarSign, Filter, LoaderCircle, Moon, Pencil, Plus, RefreshCw, Search, Settings, ShoppingBag, Sparkles, Sun, TrendingUp, Trash2, Type, Wallet, X } from 'lucide-react'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
const money = (value) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value)
const productPhoto = '/branding/chimiloco.png'
const whatsappUrl = 'https://wa.me/573154743003?text=Hola%20Chimi%20Loco%2C%20quiero%20hacer%20un%20pedido.'
const ingredientDetails = {
  'Cebolla de huevo': {
    headline: 'Un sabor que empieza en la cebolla.',
    description: 'Aporta dulzura y cuerpo: la base que hace cada cucharada más redonda.',
    quote: '“La frescura empieza con ingredientes de verdad.”',
  },
  'Cebolla larga': {
    headline: 'Frescura que se siente desde el primer bocado.',
    description: 'Su nota verde y suave le da al chimichurri ese carácter casero que acompaña cada plato.',
    quote: '“Un toque verde puede cambiar toda la mesa.”',
  },
  Perejil: {
    headline: 'El verde fresco que despierta cada plato.',
    description: 'Aromático y lleno de vida, el perejil pone frescura en cada cucharada.',
    quote: '“Lo fresco se nota. Lo hecho con cariño también.”',
  },
  Cilantro: {
    headline: 'Un aroma fresco, una experiencia distinta.',
    description: 'El cilantro suma personalidad y un aroma vibrante a esta mezcla artesanal.',
    quote: '“Cada hierba tiene su momento para brillar.”',
  },
  Ajo: {
    headline: 'Ese toque intenso que pide otra cucharada.',
    description: 'El ajo reúne los sabores y deja una nota sabrosa que combina con todo.',
    quote: '“El secreto está en el equilibrio de cada sabor.”',
  },
  Aceite: {
    headline: 'La textura perfecta para compartir.',
    description: 'El aceite une las hierbas en una mezcla suave, generosa y lista para servir.',
    quote: '“Una buena mezcla encuentra su propio equilibrio.”',
  },
  Vinagre: {
    headline: 'Un toque vibrante que equilibra el sabor.',
    description: 'El vinagre aporta el punto fresco que hace que cada ingrediente resalte.',
    quote: '“El contraste justo hace inolvidable cada bocado.”',
  },
}
const parseOrderDate = (value) => {
  if (!value) return null
  const normalized = /^\d{4}-\d{2}-\d{2} \d/.test(value) ? `${value.replace(' ', 'T')}Z` : value
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

const localDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function App() {
  const [view, setView] = useState('home')
  const [adminPassword, setAdminPassword] = useState('')
  const [showPasswordDialog, setShowPasswordDialog] = useState(false)
  const [showPriceDialog, setShowPriceDialog] = useState(false)
  const [deletingOrder, setDeletingOrder] = useState(null)
  const [editingOrder, setEditingOrder] = useState(null)
  const [savingOrder, setSavingOrder] = useState(false)
  const [editForm, setEditForm] = useState({ customerName: '', quantity: 1 })
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [notice, setNotice] = useState(null)
  const [productForm, setProductForm] = useState({ name: 'Chimichurri clásico', price: '', stock: 0 })
  const [orderForm, setOrderForm] = useState({ customerName: '', productId: '', quantity: 1 })
  const [orderSearch, setOrderSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [productFilter, setProductFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [selectedIngredient, setSelectedIngredient] = useState('Cebolla de huevo')
  const [adminTheme, setAdminTheme] = useState(() => typeof window !== 'undefined' && window.localStorage.getItem('chimiloco-admin-theme') === 'dark' ? 'dark' : 'light')
  const [largeAdminText, setLargeAdminText] = useState(() => typeof window !== 'undefined' && window.localStorage.getItem('chimiloco-admin-text') === 'large')

  const notify = (message, type = 'success', title) => {
    setNotice({
      message,
      type,
      title: title || (type === 'error' ? 'No se pudo completar' : 'Listo'),
    })
  }

  const loadData = async () => {
    const [productsResponse, ordersResponse] = await Promise.all([fetch(`${apiUrl}/products`), fetch(`${apiUrl}/orders` )])
    const nextProducts = await productsResponse.json()
    setProducts(nextProducts)
    setOrderForm((current) => ({ ...current, productId: current.productId || String(nextProducts[0]?.id || '') }))
    setOrders(await ordersResponse.json())
  }

  useEffect(() => { loadData().catch(() => notify('No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.', 'error', 'Sin conexión')) }, [])
  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(null), notice.type === 'error' ? 6500 : 4800)
    return () => window.clearTimeout(timeout)
  }, [notice])
  const pending = orders.filter((order) => order.status === 'pending')
  const delivered = orders.filter((order) => order.status === 'delivered')
  const revenue = orders.reduce((total, order) => total + order.total, 0)
  const outstanding = orders.reduce((total, order) => total + (order.paid ? 0 : order.total), 0)
  const collected = revenue - outstanding
  const unitsSold = orders.reduce((total, order) => total + (Number(order.quantity) || 0), 0)
  const averageOrder = orders.length ? revenue / orders.length : 0
  const deliveryRate = orders.length ? Math.round(delivered.length / orders.length * 100) : 0
  const stockAvailable = products.reduce((total, product) => total + (Number(product.stock) || 0), 0)
  const ingredientStory = ingredientDetails[selectedIngredient]
  const searchTerm = orderSearch.trim().toLocaleLowerCase('es')
  const searchId = searchTerm.replace(/^#/, '')
  const cutoffDate = dateFilter === 'all' ? null : new Date()
  if (cutoffDate) {
    cutoffDate.setHours(0, 0, 0, 0)
    cutoffDate.setDate(cutoffDate.getDate() - Number(dateFilter) + 1)
  }
  const filteredOrders = orders.filter((order) => {
    const matchesSearch = !searchTerm
      || (searchId && String(order.id).includes(searchId))
      || order.customerName.toLocaleLowerCase('es').includes(searchTerm)
      || order.productName.toLocaleLowerCase('es').includes(searchTerm)
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const matchesPayment = paymentFilter === 'all' || (paymentFilter === 'paid' ? Boolean(order.paid) : !order.paid)
    const matchesProduct = productFilter === 'all' || String(order.productId) === productFilter
    const createdAt = parseOrderDate(order.createdAt)
    const matchesDate = !cutoffDate || (createdAt && createdAt >= cutoffDate)
    return matchesSearch && matchesStatus && matchesPayment && matchesProduct && matchesDate
  })
  const activeFilters = orderSearch || statusFilter !== 'all' || paymentFilter !== 'all' || productFilter !== 'all' || dateFilter !== 'all'
  const recentSales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - 6 + index)
    const key = localDateKey(date)
    const dayOrders = orders.filter((order) => {
      const createdAt = parseOrderDate(order.createdAt)
      return createdAt && localDateKey(createdAt) === key
    })
    return {
      label: new Intl.DateTimeFormat('es-CO', { weekday: 'short' }).format(date).replace('.', ''),
      total: dayOrders.reduce((sum, order) => sum + order.total, 0),
      count: dayOrders.length,
    }
  })
  const peakSales = Math.max(...recentSales.map((day) => day.total), 1)
  const clearOrderFilters = () => {
    setOrderSearch('')
    setStatusFilter('all')
    setPaymentFilter('all')
    setProductFilter('all')
    setDateFilter('all')
  }

  const toggleAdminTheme = () => {
    setAdminTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      window.localStorage.setItem('chimiloco-admin-theme', next)
      return next
    })
  }

  const toggleAdminText = () => {
    setLargeAdminText((current) => {
      const next = !current
      window.localStorage.setItem('chimiloco-admin-text', next ? 'large' : 'normal')
      return next
    })
  }

  const submitProduct = async (event) => {
    event.preventDefault()
    const productId = products[0]?.id
    const response = await fetch(`${apiUrl}/products/${productId}/price`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ price: productForm.price }) })
    const data = await response.json()
    if (!response.ok) return notify(data.error, 'error', 'No se pudo guardar el precio')
    setProducts((current) => current.map((product) => product.id === data.id ? data : product))
    setProductForm((current) => ({ ...current, price: '' }))
    notify('El nuevo precio ya está disponible en el catálogo.', 'success', 'Precio actualizado')
  }

  const submitOrder = async (event) => {
    event.preventDefault()
    if (savingOrder) return
    setSavingOrder(true)
    try {
      const response = await fetch(`${apiUrl}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...orderForm, productId: orderForm.productId || products[0]?.id }) })
      const data = await response.json()
      if (!response.ok) return notify(data.error, 'error', 'No se pudo crear el pedido')
      setOrders((current) => [data, ...current])
      setProducts((current) => current.map((product) => product.id === data.productId ? { ...product, stock: product.stock - Number(data.quantity) } : product))
      setOrderForm((current) => ({ ...current, customerName: '', quantity: 1 }))
      notify('¡Muy bien, mamá! El pedido quedó guardado y ya está en tu lista.', 'success', '¡Pedido anotado!')
    } catch {
      notify('No pudimos guardar el pedido. Revisa tu conexión e inténtalo de nuevo.', 'error', 'Sin conexión')
    } finally {
      setSavingOrder(false)
    }
  }

  const updateStatus = async (id, status) => {
    const response = await fetch(`${apiUrl}/orders/${id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    const data = await response.json()
    if (!response.ok) return notify(data.error, 'error', 'No se pudo actualizar el pedido')
    setOrders((current) => current.map((order) => order.id === id ? data : order))
    notify(
      status === 'delivered' ? '¡Una entrega menos! El pedido quedó marcado como entregado.' : 'El pedido volvió a tu lista para que puedas seguirlo.',
      'success',
      status === 'delivered' ? '¡Entrega lista, mamá!' : 'Pedido en seguimiento',
    )
  }

  const editOrder = (order) => {
    setEditingOrder(order)
    setEditForm({ customerName: order.customerName, quantity: order.quantity })
  }

  const submitOrderEdit = async (event) => {
    event.preventDefault()
    const response = await fetch(`${apiUrl}/orders/${editingOrder.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) })
    const data = response.status === 204 ? null : await response.json()
    if (!response.ok) return notify(data?.error || 'No se pudo editar el pedido.', 'error', 'No se guardaron los cambios')
    setOrders((current) => current.map((order) => order.id === data.id ? data : order))
    setProducts((current) => current.map((product) => product.id === data.productId ? { ...product, stock: product.stock - (Number(data.quantity) - Number(editingOrder.quantity)) } : product))
    setEditingOrder(null)
    notify('Los cambios quedaron guardados. ¡Gracias por mantener todo al día!', 'success', '¡Pedido actualizado!')
  }

  const updatePayment = async (id, paid) => {
    const response = await fetch(`${apiUrl}/orders/${id}/payment`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paid }) })
    const data = await response.json()
    if (!response.ok) return notify(data.error || 'No se pudo actualizar el pago.', 'error', 'No se pudo actualizar el pago')
    setOrders((current) => current.map((order) => order.id === id ? data : order))
    notify(
      paid ? '¡Pago recibido! Ya quedó anotado en tus cuentas.' : 'El pedido quedó nuevamente pendiente de pago.',
      'success',
      paid ? '¡Pago confirmado, mamá!' : 'Estado de pago actualizado',
    )
  }
  const deleteOrder = async (id) => {
    const order = orders.find((item) => item.id === id)
    if (order) setDeletingOrder(order)
  }

  const confirmDeleteOrder = async () => {
    if (!deletingOrder) return
    const { id } = deletingOrder
    const response = await fetch(`${apiUrl}/orders/${id}`, { method: 'DELETE' })
    if (!response.ok) {
      const data = await response.json()
      setDeletingOrder(null)
      return notify(data.error, 'error', 'No pudimos eliminar el pedido')
    }
    setDeletingOrder(null)
    setOrders((current) => current.filter((order) => order.id !== id))
    setProducts((current) => current.map((product) => product.id === deletingOrder.productId ? { ...product, stock: product.stock + Number(deletingOrder.quantity) } : product))
    notify('El pedido se eliminó y las unidades volvieron al inventario.', 'success', 'Pedido eliminado')
  }

  const requestAdminAccess = () => { setAdminPassword(''); setShowPasswordDialog(true) }
  const validateAdminAccess = (event) => {
    event.preventDefault()
    if (adminPassword !== 'angela123') return notify('Verifica la contraseña e inténtalo de nuevo.', 'error', 'Acceso no autorizado')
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
      {notice && <div className={`notice-overlay notice-${notice.type}`} role="presentation" onClick={() => setNotice(null)}>
        <section className="notice-window" role="alertdialog" aria-modal="true" aria-labelledby="notice-title" aria-describedby="notice-message" onClick={(event) => event.stopPropagation()}>
          <button className="notice-close" onClick={() => setNotice(null)} aria-label="Cerrar aviso"><X size={18} /></button>
          <span className="notice-icon" aria-hidden="true">{notice.type === 'error' ? <CircleAlert size={30} /> : <BadgeCheck size={30} />}</span>
          <span className="notice-kicker">{notice.type === 'error' ? 'Un momento, mamá' : 'Chimi Loco · Panel de mamá'}</span>
          <h2 id="notice-title">{notice.title}</h2>
          <p id="notice-message">{notice.message}</p>
          <button className="notice-continue" autoFocus onClick={() => setNotice(null)}>{notice.type === 'error' ? 'Entendido' : '¡Perfecto!'} <Check size={17} /></button>
          <span className="notice-progress" aria-hidden="true"><span /></span>
        </section>
      </div>}
      {deletingOrder && <div className="password-backdrop delete-order-backdrop" role="presentation" onClick={() => setDeletingOrder(null)}>
        <section className="password-dialog delete-order-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-order-title" aria-describedby="delete-order-description" onClick={(event) => event.stopPropagation()}>
          <button className="password-close" type="button" onClick={() => setDeletingOrder(null)} aria-label="Cancelar y cerrar"><X size={18} /></button>
          <span className="delete-order-icon"><Trash2 size={24} /></span>
          <p className="eyebrow">Confirmar eliminación · Pedido #{deletingOrder.id}</p>
          <h2 id="delete-order-title">Mamá, ¿eliminamos este pedido?</h2>
          <p id="delete-order-description">Vas a eliminar el pedido de <strong>{deletingOrder.customerName}</strong> ({deletingOrder.quantity} {Number(deletingOrder.quantity) === 1 ? 'unidad' : 'unidades'} de {deletingOrder.productName}). La acción no se puede deshacer, pero las unidades volverán al inventario.</p>
          <div className="delete-order-actions">
            <button className="secondary-button" type="button" onClick={() => setDeletingOrder(null)}>No, conservarlo</button>
            <button className="delete-confirm-button" type="button" onClick={confirmDeleteOrder}><Trash2 size={16} /> Sí, eliminar pedido</button>
          </div>
        </section>
      </div>}
      {showPasswordDialog && <div className="password-backdrop" role="presentation" onClick={() => setShowPasswordDialog(false)}><section className="password-dialog" role="dialog" aria-modal="true" aria-labelledby="password-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setShowPasswordDialog(false)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Un espacio para ti</p><h2 id="password-title">Hola, mamá</h2><p>Ingresa tu clave para revisar tus pedidos, ventas e inventario.</p><form onSubmit={validateAdminAccess}><label htmlFor="admin-password">Tu contraseña<input id="admin-password" type="password" autoFocus value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} placeholder="Escribe tu contraseña" /></label><button className="primary-button" type="submit">Entrar a mis pedidos <ArrowRight size={16} /></button></form></section></div>}
      {showPriceDialog && <div className="password-backdrop" role="presentation" onClick={() => setShowPriceDialog(false)}><section className="password-dialog price-dialog" role="dialog" aria-modal="true" aria-labelledby="price-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setShowPriceDialog(false)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Tu producto</p><h2 id="price-title">Ajustar precio</h2><p>Actualiza el precio que verán tus clientes en el catálogo.</p><form onSubmit={async (event) => { await submitProduct(event); setShowPriceDialog(false) }}><label htmlFor="dialog-price">Nuevo precio<input id="dialog-price" required min="0" type="number" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} placeholder="12000" /></label><button className="primary-button" type="submit">Guardar precio <Check size={17} /></button></form></section></div>}
      {editingOrder && <div className="password-backdrop" role="presentation" onClick={() => setEditingOrder(null)}><section className="password-dialog edit-order-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-order-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setEditingOrder(null)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Pedido #{editingOrder.id}</p><h2 id="edit-order-title">Editar pedido</h2><p>¿Necesitas corregir algo, mamá? Aquí puedes actualizar el nombre o la cantidad.</p><form onSubmit={submitOrderEdit}><label htmlFor="edit-customer">Nombre de la persona<input id="edit-customer" required minLength="2" value={editForm.customerName} onChange={(event) => setEditForm({ ...editForm, customerName: event.target.value })} /></label><label htmlFor="edit-quantity">Número de productos<input id="edit-quantity" required min="1" max="100000" type="number" value={editForm.quantity} onChange={(event) => setEditForm({ ...editForm, quantity: event.target.value })} /></label><div className="edit-dialog-actions"><button className="secondary-button" type="button" onClick={() => setEditingOrder(null)}>Dejarlo así</button><button className="primary-button" type="submit">Guardar cambios <Check size={17} /></button></div></form></section></div>}

      {view === 'home' ? <main>
        <section className="top-banner"><img src="/branding/banner.png" alt="Frasco de chimichurri Chimi Loco" /><div className="banner-shade"></div><div className="banner-copy"><p className="banner-kicker">Chimichurri artesanal</p><h1>Más que una salsa,<br /><em>es una experiencia.</em></h1><p>El sabor fresco y casero que transforma cada comida.</p><button className="banner-button" onClick={() => document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' })}>Conoce nuestro sabor <ArrowRight size={16} /></button></div><div className="banner-scroll"><span>Descubre el sabor de casa</span><ArrowRight size={15} /></div></section>
        <section className="hero-section"><div className="hero-copy"><p className="eyebrow"><Sparkles size={15} /> Más que una salsa, es una experiencia</p><h1>El sabor verde que <em>se queda contigo.</em></h1><p className="hero-text">Fresco, casero y delicioso. Un chimichurri artesanal que transforma carnes, arepas, empanadas y cada comida especial.</p><button className="primary-button" onClick={() => document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' })}>Conocer el producto <ArrowRight size={17} /></button><div className="contact-note"><span>Pedidos por WhatsApp</span><strong>315 474 3003</strong></div></div><div className="hero-product"><div className="gold-disc"></div><div className="product-frame"><img src={productPhoto} alt="Frasco de Chimichurri Chimi Loco" /></div><p>Chimichurri clásico · 250 g</p></div></section>
        <div className="flavor-marquee" aria-hidden="true">
          <div className="flavor-marquee-track">
            <div className="flavor-marquee-items"><span>Ingredientes naturales</span><i>✳</i><span>Hecho con cariño</span><i>✳</i><span>Sabor único</span><i>✳</i><span>Ideal para compartir</span><i>✳</i></div>
            <div className="flavor-marquee-items" aria-hidden="true"><span>Ingredientes naturales</span><i>✳</i><span>Hecho con cariño</span><i>✳</i><span>Sabor único</span><i>✳</i><span>Ideal para compartir</span><i>✳</i></div>
          </div>
        </div>
        <section id="catalogo" className="catalog-section"><div className="section-heading"><div><p className="eyebrow">Ingredientes de la casa</p><h2 key={selectedIngredient} className="ingredient-headline" aria-live="polite">{ingredientStory.headline}</h2><p className="ingredients-intro" key={`${selectedIngredient}-description`}>{ingredientStory.description}</p></div></div><div className="ingredients-list" aria-label="Elige un ingrediente para conocer su sabor">{Object.keys(ingredientDetails).map((ingredient) => <button className={`ingredient-chip ${selectedIngredient === ingredient ? 'is-selected' : ''}`} type="button" key={ingredient} aria-pressed={selectedIngredient === ingredient} onClick={() => setSelectedIngredient(ingredient)}>{ingredient}</button>)}</div><div className="ingredients-story"><p className="ingredients-quote" key={`${selectedIngredient}-quote`}>{ingredientStory.quote}</p><div><p>Selecciona cada ingrediente y descubre cómo aporta frescura, aroma y equilibrio a nuestra mezcla artesanal.</p><a className="ghost-button" href={whatsappUrl} target="_blank" rel="noreferrer">Hacer mi pedido <ArrowRight size={15} /></a></div></div></section>
        <section className="feature-section"><div className="feature-copy"><p className="eyebrow">La experiencia Chimi Loco</p><h2>El toque perfecto para tus platos.</h2><p>Una textura llena de hierbas, frescura y sabor casero. Hecho para compartir y disfrutar sin complicaciones.</p><div className="feature-points"><span>✓ Ingredientes naturales</span><span>✓ Sabor único</span><span>✓ Ideal para tus comidas</span></div></div><img src="/branding/img1.png" alt="Chimichurri fresco servido desde el frasco" /></section><section className="use-section"><div className="use-image"><img src="/branding/idealparacarnes.png" alt="Chimichurri sobre carne a la parrilla" /></div><div><p className="eyebrow">Para cada ocasión</p><h2>De la parrilla a tu mesa.</h2><p>Combínalo con carnes, pollo, pescado, verduras y mucho más. El sabor que convierte una receta cotidiana en una experiencia.</p><a className="ghost-button" href={whatsappUrl} target="_blank" rel="noreferrer">Hacer mi pedido <ArrowRight size={15} /></a></div></section>
      </main> : <main className={`admin-page ${adminTheme === 'dark' ? 'admin-dark' : ''} ${largeAdminText ? 'admin-large-text' : ''}`}>
        <div className="admin-heading"><div><button className="back-button" onClick={() => setView('home')}><ArrowLeft size={15} /> Volver al catálogo</button><p className="eyebrow">Tu espacio de trabajo</p><h1>¡Hola, mamá!</h1><p>Qué bueno tenerte aquí. Revisa tus pedidos y ventas en un solo lugar.</p></div><div className="admin-heading-actions"><button className="admin-view-toggle" type="button" onClick={toggleAdminTheme} aria-label={adminTheme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'} title={adminTheme === 'dark' ? 'Modo claro' : 'Modo oscuro'}>{adminTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button><button className={`admin-view-toggle text-size-toggle ${largeAdminText ? 'is-active' : ''}`} type="button" onClick={toggleAdminText} aria-pressed={largeAdminText} aria-label={largeAdminText ? 'Usar texto normal' : 'Agrandar texto'} title={largeAdminText ? 'Texto normal' : 'Agrandar texto'}><Type size={18} /><span>{largeAdminText ? 'A−' : 'A+'}</span></button><button className="settings-button" onClick={openPriceSettings} title="Ajustar precio" aria-label="Ajustar precio"><Settings size={17} /></button><button className="refresh-button" onClick={() => loadData()}><RefreshCw size={16} /> Actualizar</button></div></div>
        <div className="stats-grid">
          <div className="stat-card"><span>Pedidos registrados</span><strong>{orders.length}</strong><ClipboardList /><small>{delivered.length} entregados</small></div>
          <div className="stat-card"><span>En proceso</span><strong>{pending.length}</strong><RefreshCw /><small>Por completar</small></div>
          <div className="stat-card"><span>Ventas totales</span><strong>{money(revenue)}</strong><ShoppingBag /><small>{money(collected)} recaudados</small></div>
          <div className="stat-card"><span>Por cobrar</span><strong>{money(outstanding)}</strong><Wallet /><small>Pedidos sin pago</small></div>
        </div>
        <section className="admin-analytics" aria-label="Resumen de ventas">
          <article className="panel sales-chart-panel">
            <div className="panel-heading">
              <div><p className="eyebrow"><TrendingUp size={14} /> Rendimiento</p><h2>Actividad reciente</h2></div>
              <span className="analytics-period"><CalendarDays size={14} /> Últimos 7 días</span>
            </div>
            <div className="sales-chart" role="img" aria-label="Ventas por día durante los últimos siete días">
              {recentSales.map((day, index) => <div className="sales-chart-day" key={`${day.label}-${index}`} title={`${day.count} pedidos · ${money(day.total)}`}>
                <span className="sales-chart-value">{day.total > 0 ? money(day.total) : ''}</span>
                <div className="sales-chart-track"><span style={{ height: `${day.total ? Math.max(8, day.total / peakSales * 100) : 3}%` }} /></div>
                <span className="sales-chart-label">{day.label}</span>
              </div>)}
            </div>
            <div className="chart-footer"><span><i /> {recentSales.reduce((sum, day) => sum + day.count, 0)} pedidos · ventas en el periodo</span><strong>{money(recentSales.reduce((sum, day) => sum + day.total, 0))}</strong></div>
          </article>
          <article className="panel admin-insights">
            <div className="panel-heading"><div><p className="eyebrow"><Sparkles size={14} /> Resumen de operación</p><h2>Indicadores clave</h2></div><ArrowUpRight size={20} /></div>
            <div className="operation-metrics">
              <div><span>Ticket promedio</span><strong>{money(averageOrder)}</strong></div>
              <div><span>Unidades vendidas</span><strong>{unitsSold}</strong></div>
              <div><span>Pedidos entregados</span><strong>{deliveryRate}%</strong></div>
              <div><span>Stock disponible</span><strong>{stockAvailable} <small>uds.</small></strong></div>
            </div>
            <div className="collection-progress">
              <div><span>Recaudo de ventas</span><strong>{revenue ? `${Math.round(collected / revenue * 100)}%` : '0%'}</strong></div>
              <div className="collection-progress-track"><span style={{ width: `${revenue ? Math.round(collected / revenue * 100) : 0}%` }} /></div>
              <small>{money(collected)} pagados de {money(revenue)}</small>
            </div>
          </article>
        </section>
        <div className="admin-columns"><section className="panel"><div className="panel-heading"><div><p className="eyebrow">Nuevo movimiento</p><h2>Anotar un pedido</h2></div><ClipboardList size={21} /></div><form onSubmit={submitOrder} className="form-grid"><label>Nombre de la persona<input required value={orderForm.customerName} onChange={(event) => setOrderForm({ ...orderForm, customerName: event.target.value })} placeholder="Ej. Valentina Gómez" /></label><label className="product-field">Producto<select required value={orderForm.productId} onChange={(event) => setOrderForm({ ...orderForm, productId: event.target.value })}><option value="">Selecciona un producto</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stock} disponibles</option>)}</select></label><label>Cantidad<input required min="1" type="number" value={orderForm.quantity} onChange={(event) => setOrderForm({ ...orderForm, quantity: event.target.value })} /></label><button className="primary-button" type="submit" disabled={savingOrder}>{savingOrder ? <><LoaderCircle className="button-spinner" size={17} /> Guardando…</> : <>Guardar pedido <Plus size={17} /></>}</button></form></section><section className="panel"><div className="panel-heading"><div><p className="eyebrow">Configuración</p><h2>Ajustes de precio</h2></div><ShoppingBag size={21} /></div><form onSubmit={submitProduct} className="form-grid"><label className="hidden-field">Nombre<input value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></label><div className="split-fields"><label>Nuevo precio<input required min="0" type="number" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} placeholder="$ 12.000" /></label><label className="hidden-field">Stock<input value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label></div><button className="secondary-button" type="submit">Guardar precio <Check size={17} /></button></form></section></div>
        <section className="panel orders-panel">
          <div className="panel-heading"><div><p className="eyebrow">Todo bajo control, mamá</p><h2>Tus pedidos</h2></div><span className="order-count">{filteredOrders.length} de {orders.length} pedidos</span></div>
          <div className="order-filters">
            <label className="order-search"><Search size={17} /><input type="search" value={orderSearch} onChange={(event) => setOrderSearch(event.target.value)} placeholder="Buscar cliente, producto o #pedido" aria-label="Buscar pedidos" /></label>
            <label><Filter size={15} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filtrar por estado"><option value="all">Todos los estados</option><option value="pending">En proceso</option><option value="delivered">Entregados</option></select></label>
            <label><CircleDollarSign size={15} /><select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} aria-label="Filtrar por pago"><option value="all">Todos los pagos</option><option value="paid">Pagados</option><option value="unpaid">Por cobrar</option></select></label>
            <label><ShoppingBag size={15} /><select value={productFilter} onChange={(event) => setProductFilter(event.target.value)} aria-label="Filtrar por producto"><option value="all">Todos los productos</option>{products.map((product) => <option key={product.id} value={String(product.id)}>{product.name}</option>)}</select></label>
            <label><CalendarDays size={15} /><select value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} aria-label="Filtrar por fecha"><option value="all">Cualquier fecha</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option></select></label>
            {activeFilters && <button className="clear-filters" type="button" onClick={clearOrderFilters}><X size={14} /> Limpiar</button>}
          </div>
          <div className="orders-table"><div className="table-row table-head"><span>Persona</span><span>Producto</span><span>Cant.</span><span>Total</span><span>Estado</span><span>Pago</span><span>Acciones</span></div>
            {orders.length === 0 ? <p className="empty-state">Aún no hay pedidos registrados.</p> : filteredOrders.length === 0 ? <p className="empty-state">No encontramos pedidos con esos filtros. Prueba cambiarlos o <button type="button" onClick={clearOrderFilters}>limpia la búsqueda</button>.</p> : filteredOrders.map((order) => <div className="table-row" key={order.id}><strong>{order.customerName}</strong><span>{order.productName}</span><span>{order.quantity}</span><strong>{money(order.total)}</strong><span className={`status ${order.status}`}>{order.status === 'delivered' ? 'Entregado' : 'En proceso'}</span><span className={`status payment-status ${order.paid ? 'is-paid' : ''}`}>{order.paid ? 'Pagado' : 'No pagado'}</span><div className="order-actions"><button className={`icon-action payment-action ${order.paid ? 'is-paid' : ''}`} title={order.paid ? 'Marcar como no pagado' : 'Marcar como pagado'} aria-label={order.paid ? 'Marcar como no pagado' : 'Marcar como pagado'} onClick={() => updatePayment(order.id, !order.paid)}><CircleDollarSign size={15} /></button><button className="icon-action edit" title="Editar pedido" aria-label="Editar pedido" onClick={() => editOrder(order)}><Pencil size={15} /></button><button className="icon-action delete" title="Eliminar pedido" aria-label="Eliminar pedido" onClick={() => deleteOrder(order.id)}><Trash2 size={15} /></button><button className="status-button" onClick={() => updateStatus(order.id, order.status === 'delivered' ? 'pending' : 'delivered')}><Check size={14} /> <span>{order.status === 'delivered' ? 'Reabrir' : 'Entregar'}</span></button></div></div>)}
          </div>
        </section>
      </main>}
      <footer><div className="footer-brand"><img src="/branding/logoBlanco.png" alt="Chimi Loco" /><span>Sabor de casa</span></div><span>© 2026</span></footer>
    </div>
  )
}

export default App
