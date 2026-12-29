import { useEffect, useState } from 'react'
import { ArrowRight, BadgeCheck, Check, CircleAlert, ClipboardList, MessageCircle, ShoppingBag, Sparkles, Trash2, Utensils, X } from 'lucide-react'
import AdminDashboard from './AdminDashboard.jsx'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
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
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [hasLoadedData, setHasLoadedData] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null)
  const [productForm, setProductForm] = useState({ price: '' })
  const [orderForm, setOrderForm] = useState({ customerName: '', productId: '', quantity: 1 })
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
    setIsLoadingData(true)
    setLoadError('')
    try {
      const [productsResponse, ordersResponse] = await Promise.all([fetch(`${apiUrl}/products`), fetch(`${apiUrl}/orders` )])
      if (!productsResponse.ok || !ordersResponse.ok) throw new Error('El servidor no pudo cargar los pedidos y productos.')
      const [nextProducts, nextOrders] = await Promise.all([productsResponse.json(), ordersResponse.json()])
      if (!Array.isArray(nextProducts) || !Array.isArray(nextOrders)) throw new Error('La respuesta del servidor no tiene el formato esperado.')
      setProducts(nextProducts)
      setOrderForm((current) => ({ ...current, productId: current.productId || String(nextProducts[0]?.id || '') }))
      setOrders(nextOrders)
      setHasLoadedData(true)
    } catch (error) {
      setLoadError(error instanceof TypeError ? 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.' : error instanceof Error ? error.message : 'No se pudieron cargar los datos.')
      throw error
    } finally {
      setIsLoadingData(false)
    }
  }

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(null), notice.type === 'error' ? 6500 : 4800)
    return () => window.clearTimeout(timeout)
  }, [notice])
  const ingredientStory = ingredientDetails[selectedIngredient]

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
    try {
      const productId = products[0]?.id
      const response = await fetch(`${apiUrl}/products/${productId}/price`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ price: productForm.price }) })
      const data = await response.json()
      if (!response.ok) {
        notify(data.error, 'error', 'No se pudo guardar el precio')
        return false
      }
      setProducts((current) => current.map((product) => product.id === data.id ? data : product))
      setProductForm((current) => ({ ...current, price: '' }))
      notify('El nuevo precio ya está disponible en el catálogo.', 'success', 'Precio actualizado')
      return true
    } catch {
      notify('No se pudo conectar con el servidor. El precio no se guardó.', 'error', 'Sin conexión')
      return false
    }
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
      setOrderForm((current) => ({ ...current, customerName: '', quantity: 1 }))
      notify('¡Muy bien, mamá! El pedido quedó guardado y ya está en tu lista.', 'success', '¡Pedido anotado!')
    } catch {
      notify('No pudimos guardar el pedido. Revisa tu conexión e inténtalo de nuevo.', 'error', 'Sin conexión')
    } finally {
      setSavingOrder(false)
    }
  }

  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`${apiUrl}/orders/${id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
      const data = await response.json()
      if (!response.ok) return notify(data.error, 'error', 'No se pudo actualizar el pedido')
      setOrders((current) => current.map((order) => order.id === id ? data : order))
      notify(
        status === 'delivered' ? '¡Una entrega menos! El pedido quedó marcado como entregado.' : 'El pedido volvió a tu lista para que puedas seguirlo.',
        'success',
        status === 'delivered' ? '¡Entrega lista, mamá!' : 'Pedido en seguimiento',
      )
    } catch {
      notify('No se pudo conectar con el servidor. El estado no se actualizó.', 'error', 'Sin conexión')
    }
  }

  const editOrder = (order) => {
    setEditingOrder(order)
    setEditForm({ customerName: order.customerName, quantity: order.quantity })
  }

  const submitOrderEdit = async (event) => {
    event.preventDefault()
    try {
      const response = await fetch(`${apiUrl}/orders/${editingOrder.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) })
      const data = response.status === 204 ? null : await response.json()
      if (!response.ok) return notify(data?.error || 'No se pudo editar el pedido.', 'error', 'No se guardaron los cambios')
      setOrders((current) => current.map((order) => order.id === data.id ? data : order))
      setEditingOrder(null)
      notify('Los cambios quedaron guardados. ¡Gracias por mantener todo al día!', 'success', '¡Pedido actualizado!')
    } catch {
      notify('No se pudo conectar con el servidor. Los cambios no se guardaron.', 'error', 'Sin conexión')
    }
  }

  const updatePayment = async (id, paid) => {
    try {
      const response = await fetch(`${apiUrl}/orders/${id}/payment`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paid }) })
      const data = await response.json()
      if (!response.ok) return notify(data.error || 'No se pudo actualizar el pago.', 'error', 'No se pudo actualizar el pago')
      setOrders((current) => current.map((order) => order.id === id ? data : order))
      notify(
        paid ? '¡Pago recibido! Ya quedó anotado en tus cuentas.' : 'El pedido quedó nuevamente pendiente de pago.',
        'success',
        paid ? '¡Pago confirmado, mamá!' : 'Estado de pago actualizado',
      )
    } catch {
      notify('No se pudo conectar con el servidor. El pago no se actualizó.', 'error', 'Sin conexión')
    }
  }
  const deleteOrder = async (id) => {
    const order = orders.find((item) => item.id === id)
    if (order) setDeletingOrder(order)
  }

  const confirmDeleteOrder = async () => {
    if (!deletingOrder) return
    const { id } = deletingOrder
    try {
      const response = await fetch(`${apiUrl}/orders/${id}`, { method: 'DELETE' })
      if (!response.ok) {
        const data = await response.json()
        setDeletingOrder(null)
        return notify(data.error, 'error', 'No pudimos eliminar el pedido')
      }
      setDeletingOrder(null)
      setOrders((current) => current.filter((order) => order.id !== id))
      notify('El pedido se eliminó correctamente.', 'success', 'Pedido eliminado')
    } catch {
      setDeletingOrder(null)
      notify('No se pudo conectar con el servidor. El pedido sigue guardado.', 'error', 'Sin conexión')
    }
  }

  const requestAdminAccess = () => { setAdminPassword(''); setShowPasswordDialog(true) }
  const validateAdminAccess = (event) => {
    event.preventDefault()
    if (adminPassword !== 'angela123') return notify('Verifica la contraseña e inténtalo de nuevo.', 'error', 'Acceso no autorizado')
    setShowPasswordDialog(false)
    setAdminPassword('')
    setView('admin')
    loadData().catch(() => {})
  }

  const openPriceSettings = () => {
    setProductForm({ price: String(products[0]?.price || '') })
    setShowPriceDialog(true)
  }

  const refreshData = () => loadData().catch(() => {})

  return (
    <div className="app-shell">
      <header className={`topbar ${view === 'home' ? 'topbar-over-banner' : ''}`}>
        <button className="brand" onClick={() => setView('home')} aria-label="Ir al inicio"><img src={view === 'home' ? '/branding/logoBlanco.png' : '/branding/logo.png'} alt="Chimi Loco" /></button>
        <nav aria-label="Navegación principal">
          {view === 'home' ? <>
            <a className="home-nav-link" href="#producto" aria-label="Producto" title="Producto"><ShoppingBag size={16} /><span>Producto</span></a>
            <a className="home-nav-link" href="#catalogo" aria-label="Ingredientes" title="Ingredientes"><Sparkles size={16} /><span>Ingredientes</span></a>
            <a className="home-nav-link" href="#usos" aria-label="Usos" title="Usos"><Utensils size={16} /><span>Usos</span></a>
            <a className="home-order-link" href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="Pedir por WhatsApp" title="Pedir por WhatsApp"><MessageCircle size={16} /><span>Pedir</span></a>
          </> : <button className="catalog-nav" onClick={() => setView('home')} title="Catálogo">Catálogo</button>}
          <button className={`admin-nav ${view === 'admin' ? 'nav-active' : ''}`} onClick={view === 'admin' ? undefined : requestAdminAccess} disabled={view === 'admin'} aria-label="Administración" title="Administración"><ClipboardList size={16} /><span>Administración</span></button>
        </nav>
      </header>
      {notice && <div className="app-toast-stack">
        <section className={`app-toast app-toast-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-live={notice.type === 'error' ? 'assertive' : 'polite'} aria-atomic="true" aria-labelledby="notice-title" aria-describedby="notice-message">
          <button className="app-toast-close" type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso"><X size={17} /></button>
          <span className="app-toast-icon" aria-hidden="true">{notice.type === 'error' ? <CircleAlert size={21} /> : <BadgeCheck size={21} />}</span>
          <div className="app-toast-copy"><span className="app-toast-kicker">{notice.type === 'error' ? 'Aviso' : 'Chimi Loco'}</span><h2 id="notice-title">{notice.title}</h2><p id="notice-message">{notice.message}</p></div>
          <span className="app-toast-progress" aria-hidden="true"><span /></span>
        </section>
      </div>}
      {deletingOrder && <div className="password-backdrop delete-order-backdrop" role="presentation" onClick={() => setDeletingOrder(null)}>
        <section className="password-dialog delete-order-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-order-title" aria-describedby="delete-order-description" onClick={(event) => event.stopPropagation()}>
          <button className="password-close" type="button" onClick={() => setDeletingOrder(null)} aria-label="Cancelar y cerrar"><X size={18} /></button>
          <span className="delete-order-icon"><Trash2 size={24} /></span>
          <p className="eyebrow">Confirmar eliminación · Pedido #{deletingOrder.id}</p>
          <h2 id="delete-order-title">Mamá, ¿eliminamos este pedido?</h2>
          <p id="delete-order-description">Vas a eliminar el pedido de <strong>{deletingOrder.customerName}</strong> ({deletingOrder.quantity} {Number(deletingOrder.quantity) === 1 ? 'unidad' : 'unidades'} de {deletingOrder.productName}). La acción no se puede deshacer.</p>
          <div className="delete-order-actions">
            <button className="secondary-button" type="button" onClick={() => setDeletingOrder(null)}>No, conservarlo</button>
            <button className="delete-confirm-button" type="button" onClick={confirmDeleteOrder}><Trash2 size={16} /> Sí, eliminar pedido</button>
          </div>
        </section>
      </div>}
      {showPasswordDialog && <div className="password-backdrop" role="presentation" onClick={() => setShowPasswordDialog(false)}><section className="password-dialog" role="dialog" aria-modal="true" aria-labelledby="password-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setShowPasswordDialog(false)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Un espacio para ti</p><h2 id="password-title">Hola, mamá</h2><p>Ingresa tu clave para revisar tus pedidos y ventas.</p><form onSubmit={validateAdminAccess}><label htmlFor="admin-password">Tu contraseña<input id="admin-password" type="password" autoFocus value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} placeholder="Escribe tu contraseña" /></label><button className="primary-button" type="submit">Entrar a mis pedidos <ArrowRight size={16} /></button></form></section></div>}
      {showPriceDialog && <div className="password-backdrop" role="presentation" onClick={() => setShowPriceDialog(false)}><section className="password-dialog price-dialog" role="dialog" aria-modal="true" aria-labelledby="price-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setShowPriceDialog(false)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Tu producto</p><h2 id="price-title">Ajustar precio</h2><p>Actualiza el precio que verán tus clientes en el catálogo.</p><form onSubmit={async (event) => { if (await submitProduct(event)) setShowPriceDialog(false) }}><label htmlFor="dialog-price">Nuevo precio<input id="dialog-price" required min="0" type="number" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} placeholder="12000" /></label><button className="primary-button" type="submit">Guardar precio <Check size={17} /></button></form></section></div>}
      {editingOrder && <div className="password-backdrop" role="presentation" onClick={() => setEditingOrder(null)}><section className="password-dialog edit-order-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-order-title" onClick={(event) => event.stopPropagation()}><button className="password-close" type="button" onClick={() => setEditingOrder(null)} aria-label="Cerrar"><X size={18} /></button><p className="eyebrow">Pedido #{editingOrder.id}</p><h2 id="edit-order-title">Editar pedido</h2><p>¿Necesitas corregir algo, mamá? Aquí puedes actualizar el nombre o la cantidad.</p><form onSubmit={submitOrderEdit}><label htmlFor="edit-customer">Nombre de la persona<input id="edit-customer" required minLength="2" value={editForm.customerName} onChange={(event) => setEditForm({ ...editForm, customerName: event.target.value })} /></label><label htmlFor="edit-quantity">Número de productos<input id="edit-quantity" required min="1" max="100000" type="number" value={editForm.quantity} onChange={(event) => setEditForm({ ...editForm, quantity: event.target.value })} /></label><div className="edit-dialog-actions"><button className="secondary-button" type="button" onClick={() => setEditingOrder(null)}>Dejarlo así</button><button className="primary-button" type="submit">Guardar cambios <Check size={17} /></button></div></form></section></div>}

      {view === 'home' ? <main>
        <section className="top-banner"><img src="/branding/banner.png" alt="Frasco de chimichurri Chimi Loco" /><div className="banner-shade"></div><div className="banner-copy"><p className="banner-kicker">Chimichurri artesanal</p><h1>Más que una salsa,<br /><em>es una experiencia.</em></h1><p>El sabor fresco y casero que transforma cada comida.</p><a className="banner-button" href="#producto">Conoce nuestro sabor <ArrowRight size={16} /></a></div><div className="banner-scroll"><span>Descubre el sabor de casa</span><ArrowRight size={15} /></div></section>
        <section id="producto" className="hero-section"><div className="hero-copy"><p className="eyebrow"><Sparkles size={15} /> Fresco, artesanal y hecho para compartir</p><h2>Un toque de sabor para <em>cada comida.</em></h2><p className="hero-text">Chimichurri clásico preparado con hierbas frescas, ideal para carnes, arepas, empanadas y mucho más.</p><a className="primary-button" href={whatsappUrl} target="_blank" rel="noreferrer">Pedir por WhatsApp <ArrowRight size={17} /></a><div className="contact-note"><span>Atención directa</span><strong>315 474 3003</strong></div></div><div className="hero-product"><div className="gold-disc"></div><div className="product-frame"><img src={productPhoto} alt="Frasco de Chimichurri Chimi Loco" /></div><p>Chimichurri clásico · 250 g</p></div></section>
        <div className="flavor-marquee" aria-hidden="true">
          <div className="flavor-marquee-track">
            <div className="flavor-marquee-items"><span>Ingredientes naturales</span><i>✳</i><span>Hecho con cariño</span><i>✳</i><span>Sabor único</span><i>✳</i><span>Ideal para compartir</span><i>✳</i></div>
            <div className="flavor-marquee-items" aria-hidden="true"><span>Ingredientes naturales</span><i>✳</i><span>Hecho con cariño</span><i>✳</i><span>Sabor único</span><i>✳</i><span>Ideal para compartir</span><i>✳</i></div>
          </div>
        </div>
        <section id="catalogo" className="catalog-section"><div className="section-heading"><div><p className="eyebrow">Ingredientes de la casa</p><h2 key={selectedIngredient} className="ingredient-headline" aria-live="polite">{ingredientStory.headline}</h2><p className="ingredients-intro" key={`${selectedIngredient}-description`}>{ingredientStory.description}</p></div></div><div className="ingredients-list" aria-label="Elige un ingrediente para conocer su sabor">{Object.keys(ingredientDetails).map((ingredient) => <button className={`ingredient-chip ${selectedIngredient === ingredient ? 'is-selected' : ''}`} type="button" key={ingredient} aria-pressed={selectedIngredient === ingredient} onClick={() => setSelectedIngredient(ingredient)}>{ingredient}</button>)}</div><div className="ingredients-story"><p className="ingredients-quote" key={`${selectedIngredient}-quote`}>{ingredientStory.quote}</p><div><p>Selecciona cada ingrediente y descubre cómo aporta frescura, aroma y equilibrio a nuestra mezcla artesanal.</p><a className="ghost-button" href={whatsappUrl} target="_blank" rel="noreferrer">Hacer mi pedido <ArrowRight size={15} /></a></div></div></section>
        <section className="feature-section"><div className="feature-copy"><p className="eyebrow">La experiencia Chimi Loco</p><h2>El toque perfecto para tus platos.</h2><p>Una textura llena de hierbas, frescura y sabor casero. Hecho para compartir y disfrutar sin complicaciones.</p><div className="feature-points"><span>✓ Ingredientes naturales</span><span>✓ Sabor único</span><span>✓ Ideal para tus comidas</span></div></div><img src="/branding/img1.png" alt="Chimichurri fresco servido desde el frasco" /></section><section id="usos" className="use-section"><div className="use-image"><img src="/branding/idealparacarnes.png" alt="Chimichurri sobre carne a la parrilla" /></div><div><p className="eyebrow">Para cada ocasión</p><h2>De la parrilla a tu mesa.</h2><p>Combínalo con carnes, pollo, pescado, verduras y mucho más. El sabor que convierte una receta cotidiana en una experiencia.</p><a className="ghost-button" href={whatsappUrl} target="_blank" rel="noreferrer">Hacer mi pedido <ArrowRight size={15} /></a></div></section>
      </main> : <AdminDashboard adminTheme={adminTheme} largeAdminText={largeAdminText} products={products} orders={orders} orderForm={orderForm} setOrderForm={setOrderForm} savingOrder={savingOrder} isLoading={isLoadingData} hasLoadedData={hasLoadedData} loadError={loadError} onGoHome={() => setView('home')} onToggleAdminTheme={toggleAdminTheme} onToggleAdminText={toggleAdminText} onOpenPriceSettings={openPriceSettings} onRefresh={refreshData} onSubmitOrder={submitOrder} onUpdateStatus={updateStatus} onUpdatePayment={updatePayment} onEditOrder={editOrder} onDeleteOrder={deleteOrder} />}
      <footer><div className="footer-brand"><img src="/branding/logoBlanco.png" alt="Chimi Loco" /><span>Sabor de casa</span></div><span>© 2026</span></footer>
    </div>
  )
}

export default App
