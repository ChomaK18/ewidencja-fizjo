import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './style.css'

navigator.storage?.persist?.() // prosi przeglądarkę, żeby nie usuwała danych przy braku miejsca
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
