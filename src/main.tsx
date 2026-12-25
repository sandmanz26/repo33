import { createRoot } from 'react-dom/client'
import '@fontsource-variable/schibsted-grotesk/index.css'
import './styles.css'
import { App } from './App'
import { getVal, initStore } from './lib/store'
import { terapkanTema } from './lib/tema'
import { native } from './lib/files'
import { sapu } from './lib/media'
import { pulihkanRute } from './lib/rekam-rute'
import { pulihkanRekam } from './lib/rekam-suara'
import { jadwalkanSalat } from './lib/salat'
import { kabar } from './ui/dialog'

await initStore()
terapkanTema(getVal('tema', 'ikut'))
createRoot(document.getElementById('root')!).render(<App />)
pulihkanRute().catch(() => {})
pulihkanRekam().then(ada => { if (ada) kabar('Rekaman terakhir berhasil diselamatkan. Ada di Rekam suara.') }, () => {})
// Jadwal pengingat salat hanya beberapa hari ke depan, jadi diperpanjang tiap kali aplikasi dibuka.
let jadwal = 0; const perpanjang = () => { if (native && !document.hidden && Date.now() - jadwal > 6 * 36e5) { jadwal = Date.now(); jadwalkanSalat() } }
perpanjang(); document.addEventListener('visibilitychange', perpanjang)
setTimeout(() => sapu().catch(() => {}), 8000)
if (!native && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {})
