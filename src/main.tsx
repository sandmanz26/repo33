import { createRoot } from 'react-dom/client'
import '@fontsource-variable/schibsted-grotesk/index.css'
import './styles.css'
import { App } from './App'
import { getVal, initStore } from './lib/store'
import { terapkanTema } from './lib/tema'
import { native } from './lib/files'
import { sapu } from './lib/media'

await initStore()
terapkanTema(getVal('tema', 'ikut'))
createRoot(document.getElementById('root')!).render(<App />)
setTimeout(() => sapu().catch(() => {}), 8000)
if (!native && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {})
