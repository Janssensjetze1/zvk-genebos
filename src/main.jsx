import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { ONDERHOUD } from './onderhoud'

// Pas inladen wat nodig is: tijdens onderhoud start de rest van de app (en dus
// de verbinding met de database) niet op
const { default: Scherm } = ONDERHOUD
  ? await import('./pages/Onderhoud.jsx')
  : await import('./App.jsx')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Scherm />
  </StrictMode>,
)
