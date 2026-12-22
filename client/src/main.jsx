import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './base.css'
import './modern.css'
import './banner-position.css'
import './lower-style.css'
import './footer-tuning.css'
import './overflow-fix.css'
import './full-page.css'
import './below-banner.css'
import './sections-style.css'
import './catalog-light.css'
import './product-focus.css'
import './catalog-depth.css'
import './ingredients-style.css'
import './ingredients-story.css'
import './section-transition.css'
import './footer-green.css'
import './footer-brand.css'
import './navbar-image-fit.css'
import './section-image-scale.css'
import './password-dialog.css'
import './admin-focus.css'
import './admin-pricing.css'
import './admin-orders.css'
import './delivery-action.css'
import './mobile-responsive.css'
import './navbar-responsive.css'
import './mobile-admin.css'
import './admin-polish.css'
import './admin-price-green.css'
import './admin-price-card-reset.css'
import './price-settings-modal.css'
import './order-edit-modal.css'
import './page-atmosphere.css'
import './brand-experience.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
}
