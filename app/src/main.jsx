import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/typography.css'
import './styles/components.css'
import App from './App.jsx'
import TestBanner from './components/TestBanner.jsx'
createRoot(document.getElementById('root')).render(
  <StrictMode><TestBanner /><App /></StrictMode>
)

// Service workern visar påminnelserna (public/sw.js). Den cachar ingenting.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
