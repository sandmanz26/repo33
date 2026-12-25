import { useEffect, useRef, useState } from 'react'
import { izinGerak, pantauGravitasi, perluIzinGerak } from './hp'
import { Btn, Catatan } from '../ui/kit'

let boleh = !perluIzinGerak
/** Gravitasi terbaru. null: menunggu. false: tidak ada sensornya. */
export function useGravitasi() {
  const [g, setG] = useState<[number, number, number] | null | false>(null), [ok, setOk] = useState(boleh), ref = useRef<[number, number, number] | null>(null)
  useEffect(() => { if (!ok) return; let raf = 0; const id = setTimeout(() => { if (!ref.current) setG(false) }, 2500), henti = pantauGravitasi((x, y, z) => { ref.current = [x, y, z]; raf ||= requestAnimationFrame(() => { raf = 0; setG(ref.current) }) }); return () => { clearTimeout(id); cancelAnimationFrame(raf); henti() } }, [ok])
  const minta = async () => { if (await izinGerak()) { boleh = true; setOk(true) } else setG(false) }
  const penjaga = !ok ? <div className="kotak"><p>Alat ini membaca sensor gerak HP.</p><Btn jenis="utama" onClick={minta}>Nyalakan sensor</Btn></div> : g === false ? <Catatan awas>Sensor gerak tidak terbaca. HP ini mungkin tidak memilikinya, atau izinnya ditolak.</Catatan> : null
  return { g: g || null, ref, penjaga }
}
