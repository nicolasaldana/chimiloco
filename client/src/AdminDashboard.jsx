import { useState } from 'react'
import { Activity, ArrowDown, ArrowUp, ArrowUpDown, BadgeCheck, BarChart3, CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, CircleDollarSign, ClipboardList, Eye, Filter, LayoutGrid, LoaderCircle, Moon, Pencil, Plus, RefreshCw, Search, Settings, ShoppingBag, Sun, Table2, TrendingUp, Trash2, Type, Wallet, X } from 'lucide-react'
import './admin-dashboard.css'

const money = (value) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(value) || 0)

const parseOrderDate = (value) => {
  if (!value) return null
  const normalized = /^\d{4}-\d{2}-\d{2} \d/.test(value) ? `${value.replace(' ', 'T')}Z` : value
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const formatDate = (value) => {
  const date = parseOrderDate(value)
  return date ? new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(date) : 'Sin fecha'
}

const statusLabel = (status) => status === 'delivered' ? 'Entregado' : 'En proceso'

function OrderStatus({ order }) {
  return <span className={`admin-status admin-status--${order.status}`}>{statusLabel(order.status)}</span>
}

function PaymentStatus({ paid }) {
  return <span className={`admin-payment ${paid ? 'is-paid' : 'is-unpaid'}`}><span aria-hidden="true" />{paid ? 'Pagado' : 'Por cobrar'}</span>
}

function OrderActions({ order, onView, onEdit, onDelete, onPayment, onStatus }) {
  return <div className="admin-order-actions">
    <button className="admin-icon-button" type="button" aria-label={`Ver pedido ${order.id}`} title="Ver detalle" onClick={() => onView(order.id)}><Eye size={16} /></button>
    <button className="admin-icon-button" type="button" aria-label={order.paid ? 'Marcar como no pagado' : 'Marcar como pagado'} title={order.paid ? 'Marcar como no pagado' : 'Marcar como pagado'} onClick={() => onPayment(order.id, !order.paid)}><CircleDollarSign size={16} /></button>
    <button className="admin-icon-button" type="button" aria-label="Editar pedido" title="Editar pedido" onClick={() => onEdit(order)}><Pencil size={16} /></button>
    <button className="admin-icon-button is-destructive" type="button" aria-label="Eliminar pedido" title="Eliminar pedido" onClick={() => onDelete(order.id)}><Trash2 size={16} /></button>
    <button className="admin-status-action" type="button" onClick={() => onStatus(order.id, order.status === 'delivered' ? 'pending' : 'delivered')}>
      <Check size={15} /><span>{order.status === 'delivered' ? 'Reabrir' : 'Entregar'}</span>
    </button>
  </div>
}

export default function AdminDashboard({
  adminTheme,
  largeAdminText,
  products,
  orders,
  orderForm,
  setOrderForm,
  savingOrder,
  isLoading,
  hasLoadedData,
  loadError,
  onGoHome,
  onToggleAdminTheme,
  onToggleAdminText,
  onOpenPriceSettings,
  onRefresh,
  onSubmitOrder,
  onUpdateStatus,
  onUpdatePayment,
  onEditOrder,
  onDeleteOrder,
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [sortKey, setSortKey] = useState('createdAt')
  const [sortDirection, setSortDirection] = useState('desc')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [ordersView, setOrdersView] = useState('table')
  const [selectedOrderId, setSelectedOrderId] = useState(null)

  const pending = orders.filter((order) => order.status === 'pending')
  const delivered = orders.filter((order) => order.status === 'delivered')
  const revenue = orders.reduce((total, order) => total + (Number(order.total) || 0), 0)
  const outstanding = orders.reduce((total, order) => total + (order.paid ? 0 : Number(order.total) || 0), 0)
  const collected = revenue - outstanding
  const unitsSold = orders.reduce((total, order) => total + (Number(order.quantity) || 0), 0)
  const averageOrder = orders.length ? revenue / orders.length : 0
  const deliveryRate = orders.length ? Math.round(delivered.length / orders.length * 100) : 0
  const paidOrdersCount = orders.filter((order) => order.paid).length
  const searchTerm = search.trim().toLocaleLowerCase('es')
  const searchId = searchTerm.replace(/^#/, '')
  const cutoffDate = dateFilter === 'all' ? null : new Date()
  if (cutoffDate) {
    cutoffDate.setHours(0, 0, 0, 0)
    cutoffDate.setDate(cutoffDate.getDate() - Number(dateFilter) + 1)
  }

  const filteredOrders = orders.filter((order) => {
    const matchesSearch = !searchTerm
      || String(order.id).includes(searchId)
      || order.customerName.toLocaleLowerCase('es').includes(searchTerm)
      || order.productName.toLocaleLowerCase('es').includes(searchTerm)
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const matchesPayment = paymentFilter === 'all' || (paymentFilter === 'paid' ? Boolean(order.paid) : !order.paid)
    const createdAt = parseOrderDate(order.createdAt)
    const matchesDate = !cutoffDate || (createdAt && createdAt >= cutoffDate)
    return matchesSearch && matchesStatus && matchesPayment && matchesDate
  })

  const sortedOrders = [...filteredOrders].sort((first, second) => {
    const firstValue = sortKey === 'createdAt' ? parseOrderDate(first.createdAt)?.getTime() || 0 : first[sortKey]
    const secondValue = sortKey === 'createdAt' ? parseOrderDate(second.createdAt)?.getTime() || 0 : second[sortKey]
    const comparison = typeof firstValue === 'number' && typeof secondValue === 'number'
      ? firstValue - secondValue
      : String(firstValue ?? '').localeCompare(String(secondValue ?? ''), 'es', { numeric: true, sensitivity: 'base' })
    return comparison * (sortDirection === 'asc' ? 1 : -1)
  })

  const pageCount = Math.max(1, Math.ceil(sortedOrders.length / pageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const pageOrders = sortedOrders.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  const activeFilters = search || statusFilter !== 'all' || paymentFilter !== 'all' || dateFilter !== 'all'
  const selectedOrder = orders.find((order) => order.id === selectedOrderId)

  const recentSales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - 6 + index)
    const key = dateKey(date)
    const dayOrders = orders.filter((order) => {
      const createdAt = parseOrderDate(order.createdAt)
      return createdAt && dateKey(createdAt) === key
    })
    return {
      label: new Intl.DateTimeFormat('es-CO', { weekday: 'short' }).format(date).replace('.', ''),
      dateLabel: new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(date).replace('.', ''),
      total: dayOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0),
      count: dayOrders.length,
    }
  })
  const peakSales = Math.max(...recentSales.map((day) => day.total), 1)
  const filteredRangeStart = sortedOrders.length ? currentPage * pageSize + 1 : 0
  const filteredRangeEnd = Math.min((currentPage + 1) * pageSize, sortedOrders.length)

  const resetPage = (updateFilter) => (event) => {
    updateFilter(event.target.value)
    setPage(0)
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setPaymentFilter('all')
    setDateFilter('all')
    setPage(0)
  }

  const changeSort = (event) => {
    setSortKey(event.target.value)
    setPage(0)
  }

  const toggleSortDirection = () => {
    setSortDirection((current) => current === 'asc' ? 'desc' : 'asc')
    setPage(0)
  }

  const openEdit = (order) => {
    setSelectedOrderId(null)
    onEditOrder(order)
  }

  const confirmDelete = (orderId) => {
    setSelectedOrderId(null)
    onDeleteOrder(orderId)
  }

  const orderActions = {
    onView: (orderId) => setSelectedOrderId(orderId),
    onEdit: openEdit,
    onDelete: confirmDelete,
    onPayment: onUpdatePayment,
    onStatus: onUpdateStatus,
  }

  return <main className={`admin-page admin-workspace ${adminTheme === 'dark' ? 'admin-dark' : ''} ${largeAdminText ? 'admin-large-text' : ''}`}>
    <header className="admin-heading" id="admin-resumen">
      <div className="admin-heading-copy">
        <button className="back-button" type="button" onClick={onGoHome}><ChevronLeft size={16} /> Volver al catálogo</button>
        <p className="eyebrow"><Activity size={14} /> Tu espacio de trabajo</p>
        <h1>¡Hola, mamá, bienvenida!</h1>
        <p><strong>Hoy todo está listo para ti.</strong> Organiza tus pedidos y sigue cada venta con tranquilidad.</p>
      </div>
      <div className="admin-heading-actions">
        <button className="admin-view-toggle" type="button" onClick={onToggleAdminTheme} aria-label={adminTheme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'} title={adminTheme === 'dark' ? 'Modo claro' : 'Modo oscuro'}>{adminTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        <button className={`admin-view-toggle text-size-toggle ${largeAdminText ? 'is-active' : ''}`} type="button" onClick={onToggleAdminText} aria-pressed={largeAdminText} aria-label={largeAdminText ? 'Usar texto normal' : 'Agrandar texto'} title={largeAdminText ? 'Texto normal' : 'Agrandar texto'}><Type size={18} /><span>{largeAdminText ? 'A−' : 'A+'}</span></button>
        <button className="admin-view-toggle" type="button" onClick={onOpenPriceSettings} aria-label="Ajustar precio" title="Ajustar precio"><Settings size={18} /></button>
        <button className="admin-refresh-button" type="button" onClick={onRefresh} disabled={isLoading}><RefreshCw size={16} className={isLoading ? 'is-spinning' : ''} />{isLoading ? 'Actualizando' : 'Actualizar'}</button>
      </div>
    </header>

    <nav className="admin-section-nav" aria-label="Secciones del panel">
      <a href="#admin-resumen"><BarChart3 size={16} /><span>Resumen</span></a>
      <a href="#admin-pedidos"><ClipboardList size={16} /><span>Pedidos</span></a>
      <a href="#admin-nuevo-pedido"><Plus size={16} /><span>Nuevo pedido</span></a>
    </nav>

    {loadError && hasLoadedData && <div className="admin-inline-error" role="alert"><CircleAlert size={18} /><span>{loadError}</span><button type="button" onClick={onRefresh}>Reintentar</button></div>}

    {!hasLoadedData && isLoading ? <section className="admin-state-panel" aria-live="polite"><LoaderCircle className="button-spinner" size={28} /><h2>Cargando tu panel</h2><p>Estamos actualizando pedidos y productos.</p></section> : null}
    {!hasLoadedData && loadError ? <section className="admin-state-panel is-error"><CircleAlert size={30} /><h2>No pudimos cargar el panel</h2><p>Comprueba la conexión e inténtalo de nuevo.</p><button className="admin-primary-button" type="button" onClick={onRefresh}><RefreshCw size={16} /> Reintentar</button></section> : null}

    {hasLoadedData && <>
      <section className="admin-stat-grid" aria-label="Estadísticas de pedidos">
        <article className="admin-stat-card stat-orders"><span>Pedidos registrados</span><strong>{orders.length}</strong><small><ClipboardList size={14} /> {delivered.length} entregados</small></article>
        <article className="admin-stat-card stat-pending"><span>En proceso</span><strong>{pending.length}</strong><small><RefreshCw size={14} /> Por completar</small></article>
        <article className="admin-stat-card stat-delivered"><span>Entregados</span><strong>{delivered.length}</strong><small><BadgeCheck size={14} /> {deliveryRate}% del total</small></article>
        <article className="admin-stat-card stat-outstanding"><span>Por cobrar</span><strong>{money(outstanding)}</strong><small><Wallet size={14} /> {orders.filter((order) => !order.paid).length} pedidos sin pago</small></article>
      </section>

      <section className="admin-analytics" aria-label="Resumen de ventas">
        <article className="admin-panel sales-chart-panel">
          <div className="admin-panel-heading"><div><p className="eyebrow"><TrendingUp size={14} /> Rendimiento</p><h2>Ventas por día</h2><p className="performance-note">Valor de los pedidos creados en cada fecha, en pesos colombianos.</p></div><span className="analytics-period"><CalendarDays size={14} /> Últimos 7 días</span></div>
          <div className="sales-chart" role="img" aria-label="Valor en pesos colombianos de los pedidos creados cada día durante los últimos siete días">
            {recentSales.map((day, index) => <div className="sales-chart-day" key={`${day.label}-${index}`} title={`${day.count} pedidos · ${money(day.total)}`}>
              <span className="sales-chart-value">{money(day.total)}</span>
              <div className="sales-chart-track"><span style={{ height: `${day.total ? Math.max(8, day.total / peakSales * 100) : 3}%` }} /></div>
              <span className="sales-chart-label"><span>{day.label}</span><small>{day.dateLabel}</small></span>
            </div>)}
          </div>
          <div className="chart-footer"><span><i /> {recentSales.reduce((sum, day) => sum + day.count, 0)} pedidos registrados</span><strong>{money(recentSales.reduce((sum, day) => sum + day.total, 0))} en pedidos</strong></div>
        </article>
        <article className="admin-panel admin-insights">
          <div className="admin-panel-heading"><div><p className="eyebrow"><ShoppingBag size={14} /> Resumen de operación</p><h2>Indicadores clave</h2></div></div>
          <div className="admin-metric-grid">
            <article><span>Ventas totales</span><strong>{money(revenue)}</strong></article>
            <article><span>Ticket promedio</span><strong>{money(averageOrder)}</strong></article>
            <article><span>Unidades vendidas</span><strong>{unitsSold}</strong></article>
            <article><span>Pedidos pagados</span><strong>{paidOrdersCount}</strong></article>
          </div>
          <div className="collection-progress">
            <div><span>Recaudo de ventas</span><strong>{revenue ? `${Math.round(collected / revenue * 100)}%` : '0%'}</strong></div>
            <div className="collection-progress-track"><span style={{ width: `${revenue ? Math.round(collected / revenue * 100) : 0}%` }} /></div>
            <small>{money(collected)} pagados de {money(revenue)}</small>
          </div>
        </article>
      </section>

      <section className="admin-panel admin-create-panel" id="admin-nuevo-pedido">
        <div className="admin-panel-heading"><div><p className="eyebrow">Nuevo movimiento</p><h2>Anotar un pedido</h2></div><ClipboardList size={20} /></div>
        <form onSubmit={onSubmitOrder} className={`admin-order-form ${products.length === 1 ? 'is-single-product' : ''}`}>
          <label>Nombre de la persona<input required value={orderForm.customerName} onChange={(event) => setOrderForm((current) => ({ ...current, customerName: event.target.value }))} placeholder="Ej. Valentina Gómez" /></label>
          {products.length === 1 ? <input type="hidden" name="productId" value={orderForm.productId} readOnly /> : <label>Producto<select required value={orderForm.productId} onChange={(event) => setOrderForm((current) => ({ ...current, productId: event.target.value }))}><option value="">Selecciona un producto</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label>}
          <label>Cantidad<input required min="1" type="number" value={orderForm.quantity} onChange={(event) => setOrderForm((current) => ({ ...current, quantity: event.target.value }))} /></label>
          <button className="admin-primary-button" type="submit" disabled={savingOrder}>{savingOrder ? <><LoaderCircle className="button-spinner" size={17} /> Guardando…</> : <>Guardar pedido <Plus size={17} /></>}</button>
        </form>
      </section>

      <section className="admin-panel admin-orders-panel" id="admin-pedidos">
        <div className="admin-panel-heading orders-heading"><div><p className="eyebrow">Seguimiento</p><h2>Pedidos</h2><p className="admin-section-description">Busca, filtra y gestiona los pedidos existentes.</p></div><div className="orders-heading-actions"><span className="order-count">{filteredOrders.length} de {orders.length}</span></div></div>

        <div className="admin-order-filters">
          <label className="admin-search"><Search size={17} /><span className="sr-only">Buscar pedidos</span><input type="search" value={search} onChange={resetPage(setSearch)} placeholder="Cliente, producto o #pedido" /></label>
          <label><Filter size={15} /><span className="sr-only">Estado</span><select value={statusFilter} onChange={resetPage(setStatusFilter)}><option value="all">Todos los estados</option><option value="pending">En proceso</option><option value="delivered">Entregados</option></select></label>
          <label><CircleDollarSign size={15} /><span className="sr-only">Pago</span><select value={paymentFilter} onChange={resetPage(setPaymentFilter)}><option value="all">Todos los pagos</option><option value="paid">Pagados</option><option value="unpaid">Por cobrar</option></select></label>
          <label><CalendarDays size={15} /><span className="sr-only">Fecha</span><select value={dateFilter} onChange={resetPage(setDateFilter)}><option value="all">Cualquier fecha</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option></select></label>
          <label className="admin-sort"><ArrowUpDown size={15} /><span className="sr-only">Ordenar por</span><select value={sortKey} onChange={changeSort}><option value="createdAt">Fecha</option><option value="customerName">Cliente</option><option value="productName">Producto</option><option value="total">Total</option><option value="quantity">Cantidad</option></select><button type="button" onClick={toggleSortDirection} aria-label={sortDirection === 'asc' ? 'Orden ascendente' : 'Orden descendente'} title={sortDirection === 'asc' ? 'Orden ascendente' : 'Orden descendente'}>{sortDirection === 'asc' ? <ArrowUp size={15} /> : <ArrowDown size={15} />}</button></label>
          {activeFilters && <button className="admin-clear-filters" type="button" onClick={clearFilters}><X size={14} /> Limpiar</button>}
        </div>

        <div className="admin-orders-toolbar">
          <div className="admin-view-switch" role="group" aria-label="Vista de pedidos">
            <button type="button" className={ordersView === 'table' ? 'is-active' : ''} aria-pressed={ordersView === 'table'} onClick={() => setOrdersView('table')}><Table2 size={16} /> Tabla</button>
            <button type="button" className={ordersView === 'kanban' ? 'is-active' : ''} aria-pressed={ordersView === 'kanban'} onClick={() => setOrdersView('kanban')}><LayoutGrid size={16} /> Kanban</button>
          </div>
          <span className="admin-range-label">{filteredRangeStart}–{filteredRangeEnd} de {sortedOrders.length}</span>
        </div>

        {ordersView === 'table' ? <div className="admin-table-wrap">
          <table className="admin-orders-table">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Producto</th><th>Cantidad</th><th>Total</th><th>Estado</th><th>Pago</th><th>Acciones</th></tr></thead>
            <tbody>
              {pageOrders.map((order) => <tr key={order.id}>
                <td data-label="Pedido"><span className="order-id">#{order.id}</span></td>
                <td data-label="Cliente"><strong>{order.customerName}</strong></td>
                <td data-label="Producto">{order.productName}</td>
                <td data-label="Cantidad">{order.quantity}</td>
                <td data-label="Total"><strong>{money(order.total)}</strong></td>
                <td data-label="Estado"><OrderStatus order={order} /></td>
                <td data-label="Pago"><PaymentStatus paid={order.paid} /></td>
                <td data-label="Acciones"><OrderActions order={order} {...orderActions} /></td>
              </tr>)}
              {!pageOrders.length && <tr><td colSpan="8"><div className="admin-empty-state"><ClipboardList size={24} /><strong>{orders.length ? 'No hay pedidos con estos filtros' : 'Todavía no hay pedidos'}</strong><span>{orders.length ? 'Prueba cambiando los criterios de búsqueda.' : 'Los nuevos pedidos aparecerán aquí.'}</span></div></td></tr>}
            </tbody>
          </table>
        </div> : <div className="admin-kanban-board">
          {[{ status: 'pending', label: 'En proceso', items: filteredOrders.filter((order) => order.status === 'pending') }, { status: 'delivered', label: 'Entregados', items: filteredOrders.filter((order) => order.status === 'delivered') }].map((column) => <section className={`admin-kanban-column column-${column.status}`} key={column.status} aria-label={`${column.label}: ${column.items.length} pedidos`}>
            <header><div><span className={`kanban-dot dot-${column.status}`} /><h3>{column.label}</h3></div><span className="kanban-count">{column.items.length}</span></header>
            <div className="admin-kanban-cards">{column.items.map((order) => <article className="admin-kanban-card" key={order.id}>
              <div className="kanban-card-top"><span className="order-id">Pedido #{order.id}</span><button className="admin-icon-button" type="button" aria-label={`Ver pedido ${order.id}`} onClick={() => setSelectedOrderId(order.id)}><Eye size={16} /></button></div>
              <strong className="kanban-customer">{order.customerName}</strong><span className="kanban-product">{order.productName} · {order.quantity} {Number(order.quantity) === 1 ? 'unidad' : 'unidades'}</span>
              <div className="kanban-card-bottom"><strong>{money(order.total)}</strong><PaymentStatus paid={order.paid} /></div>
              <div className="kanban-card-actions"><button className="admin-secondary-button" type="button" onClick={() => onUpdatePayment(order.id, !order.paid)}><CircleDollarSign size={15} />{order.paid ? 'Reabrir pago' : 'Marcar pagado'}</button><button className="admin-primary-button" type="button" onClick={() => onUpdateStatus(order.id, order.status === 'delivered' ? 'pending' : 'delivered')}><Check size={15} />{order.status === 'delivered' ? 'Reabrir' : 'Entregar'}</button></div>
            </article>)}{!column.items.length && <p className="kanban-empty">No hay pedidos en esta etapa.</p>}</div>
          </section>)}
        </div>}

        {ordersView === 'table' && <div className="admin-pagination">
          <label>Filas<select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0) }}><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label>
          <span>Página {currentPage + 1} de {pageCount}</span>
          <div><button className="admin-icon-button" type="button" aria-label="Página anterior" disabled={currentPage === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}><ChevronLeft size={17} /></button><button className="admin-icon-button" type="button" aria-label="Página siguiente" disabled={currentPage >= pageCount - 1} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}><ChevronRight size={17} /></button></div>
        </div>}
      </section>
    </>}

    {selectedOrder && <div className="admin-drawer-backdrop" role="presentation" onClick={() => setSelectedOrderId(null)}>
      <aside className="admin-order-drawer" role="dialog" aria-modal="true" aria-labelledby="order-drawer-title" onClick={(event) => event.stopPropagation()}>
        <header><div><p className="eyebrow">Detalle del pedido</p><h2 id="order-drawer-title">Pedido #{selectedOrder.id}</h2></div><button className="admin-icon-button" type="button" aria-label="Cerrar detalle" onClick={() => setSelectedOrderId(null)}><X size={18} /></button></header>
        <div className="drawer-status-row"><OrderStatus order={selectedOrder} /><PaymentStatus paid={selectedOrder.paid} /></div>
        <dl className="order-detail-list">
          <div><dt>Cliente</dt><dd>{selectedOrder.customerName}</dd></div>
          <div><dt>Producto</dt><dd>{selectedOrder.productName}</dd></div>
          <div><dt>Cantidad</dt><dd>{selectedOrder.quantity}</dd></div>
          <div><dt>Total</dt><dd>{money(selectedOrder.total)}</dd></div>
          <div><dt>Fecha de registro</dt><dd>{formatDate(selectedOrder.createdAt)}</dd></div>
        </dl>
        <div className="drawer-actions">
          <button className="admin-secondary-button" type="button" onClick={() => onUpdatePayment(selectedOrder.id, !selectedOrder.paid)}><CircleDollarSign size={16} />{selectedOrder.paid ? 'Marcar por cobrar' : 'Marcar pagado'}</button>
          <button className="admin-primary-button" type="button" onClick={() => onUpdateStatus(selectedOrder.id, selectedOrder.status === 'delivered' ? 'pending' : 'delivered')}><Check size={16} />{selectedOrder.status === 'delivered' ? 'Reabrir pedido' : 'Marcar entregado'}</button>
          <button className="admin-secondary-button" type="button" onClick={() => openEdit(selectedOrder)}><Pencil size={16} />Editar pedido</button>
          <button className="admin-danger-button" type="button" onClick={() => confirmDelete(selectedOrder.id)}><Trash2 size={16} />Eliminar pedido</button>
        </div>
      </aside>
    </div>}
  </main>
}