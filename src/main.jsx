import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useState } from 'react'
import './index.css'
import App from './App'

// painel de admin em site.com/#admin (carrega separado, não pesa pro visitante)
const Admin = lazy(() => import('./admin/Admin'))

function Raiz() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  if (hash === '#admin') return <Suspense fallback={null}><Admin /></Suspense>
  return <App />
}

createRoot(document.getElementById('root')).render(<Raiz />)
