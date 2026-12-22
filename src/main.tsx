import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './app/App'
import '@fontsource-variable/manrope/index.css'
import './app/styles/base.css'
import './app/styles/pages.css'
import './app/styles/dashboard.css'
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
