import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import { App } from './app/App'
import '@fontsource-variable/manrope/index.css'
import './app/styles/base.css'
import './app/styles/pages.css'
import './app/styles/dashboard.css'
const Router = import.meta.env.BASE_URL === '/' ? BrowserRouter : HashRouter
createRoot(document.getElementById('root')!).render(
  <Router>
    <App />
  </Router>,
)
