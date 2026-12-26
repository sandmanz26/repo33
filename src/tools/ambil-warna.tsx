import { useMemo, useState } from 'react'
import { AmbilBerkas, Btn, useKerja } from '../ui/kit'
import { FotoTitik } from '../ui/foto-titik'
import { salin } from '../ui/dialog'
import { ctx2d, muatGambar, ubahUkuran } from '../lib/image'
import { heks, warnaUtama } from '../lib/kecil'
import { getar } from '../lib/notif'

const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), tinta = (h: string) => { const [r, g, b] = rgb(h); return r * .299 + g * .587 + b * .114 > 150 ? '#111' : '#fff' }
export default function AmbilWarna() {
  const [c, setC] = useState<HTMLCanvasElement | null>(null), [t, setT] = useState<[number, number] | null>(null), k = useKerja(), utama = useMemo(() => { if (!c) return []; const s = 160 / Math.max(c.width, c.height), m = ubahUkuran(c, Math.max(1, c.width * s), Math.max(1, c.height * s)); return warnaUtama(ctx2d(m, true).getImageData(0, 0, m.width, m.height).data) }, [c])
  // Rata-rata 5 × 5 piksel, karena satu piksel saja sering cuma bintik derau kamera.
  const warna = useMemo(() => { if (!c || !t) return ''; const d = ctx2d(c, true).getImageData(Math.max(0, Math.min(c.width - 5, Math.round(t[0]) - 2)), Math.max(0, Math.min(c.height - 5, Math.round(t[1]) - 2)), Math.min(5, c.width), Math.min(5, c.height)).data, a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) a[j] += d[i + j]; const n = d.length / 4; return heks(a[0] / n, a[1] / n, a[2] / n) }, [c, t])
  if (!c) return k.bar ?? <AmbilBerkas terima={['gambar']} kamera on={([f]) => k.jalan('Membuka foto', async () => { setC(await muatGambar(f, 2000)); setT(null) })} label="Pilih foto" />
  return <><FotoTitik c={c} titik={t ? [t] : []} geser={(_, p) => setT(p)} ketuk={p => { getar(); setT(p) }} tinggi="46dvh" gambar={s => t && <circle cx={t[0]} cy={t[1]} r={13 / s} fill={warna} stroke="#fff" strokeWidth={4 / s} />} />
    {warna ? <button type="button" className="kotak" style={{ background: warna, color: tinta(warna), width: '100%', textAlign: 'left' }} onClick={() => salin(warna, warna)}><b style={{ fontSize: 34, letterSpacing: '-.02em' }} data-testid="warna">{warna}</b><span>RGB {rgb(warna).join(', ')}. Ketuk untuk menyalin</span></button> : <p className="redup">Ketuk bagian foto yang warnanya mau diambil.</p>}
    <div className="kotak"><h2>Warna utama foto ini</h2><div className="warna-bar">{utama.map(h => <button type="button" key={h} style={{ background: h, color: tinta(h) }} onClick={() => salin(h, h)}>{h}</button>)}</div></div><Btn onClick={() => setC(null)}>Foto lain</Btn></>
}
