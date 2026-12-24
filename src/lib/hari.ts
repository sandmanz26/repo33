import { useEffect, useState } from 'react'
import { ymd } from './format'

/** Tanggal hari ini yang ikut berganti saat lewat tengah malam atau saat aplikasi dibuka lagi esoknya. */
export function useHari() {
  const [h, setH] = useState(ymd())
  useEffect(() => {
    const f = () => setH(ymd()), id = setInterval(f, 20_000)
    document.addEventListener('visibilitychange', f)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', f) }
  }, [])
  return h
}
