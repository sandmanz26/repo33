import { useSyncExternalStore } from 'react'
const baca = () => location.hash.replace(/^#\/?/, '') || 'laci'
export const useRute = () => useSyncExternalStore(cb => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb) }, baca)
let dalam = 0
addEventListener('hashchange', () => { dalam++ })
export const pergi = (r: string, ganti = false) => { if (ganti) location.replace('#/' + r); else location.hash = '/' + r }
/** Kembali. Kalau aplikasi dibuka langsung di sebuah alat (pintasan), pulang ke laci. */
export const kembali = () => { if (dalam > 0) { dalam -= 2; history.back() } else pergi('laci', true) }
