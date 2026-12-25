import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ctx2d } from '../lib/image'

export type P = [number, number]
/** Foto yang bisa diperbesar dengan dua jari dan digeser. Posisi titik dalam piksel foto.
    Titik yang diseret ditampilkan di kaca pembesar, karena ujung jari menutupi yang sedang dibidik. */
export function FotoTitik({ c, titik, geser, ketuk, gambar, tinggi = '62dvh' }: { c: HTMLCanvasElement; titik: P[]; geser?: (i: number, p: P) => void; ketuk?: (p: P, dekat: number) => void; gambar?: (skala: number) => ReactNode; tinggi?: string }) {
  const kotak = useRef<HTMLDivElement>(null), kv = useRef<HTMLCanvasElement>(null), lup = useRef<HTMLCanvasElement>(null), jari = useRef(new Map<number, P>()), aksi = useRef<{ i: number; dx: number; dy: number } | null>(null), mulai = useRef<{ x: number; y: number; t: number; gerak: boolean; z: number; d: number; ox: number; oy: number } | null>(null), [ukuran, setUkuran] = useState({ w: 1, h: 1 }), [v, setV] = useState({ z: 1, x: 0, y: 0 }), [seret, setSeret] = useState<P | null>(null)
  useEffect(() => { const r = new ResizeObserver(([e]) => setUkuran({ w: e.contentRect.width, h: e.contentRect.height })); r.observe(kotak.current!); return () => r.disconnect() }, [])
  useEffect(() => { const k = kv.current!, s = Math.min(1, 2400 / Math.max(c.width, c.height)); k.width = c.width * s; k.height = c.height * s; ctx2d(k).drawImage(c, 0, 0, k.width, k.height); setV({ z: 1, x: 0, y: 0 }) }, [c])
  const dasar = Math.min(ukuran.w / c.width, ukuran.h / c.height), s = dasar * v.z, ox = (ukuran.w - c.width * s) / 2 + v.x, oy = (ukuran.h - c.height * s) / 2 + v.y
  const lokal = (e: { clientX: number; clientY: number }): P => { const r = kotak.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, keFoto = ([x, y]: P): P => [(x - ox) / s, (y - oy) / s], jepit = ([x, y]: P): P => [Math.max(0, Math.min(c.width, x)), Math.max(0, Math.min(c.height, y))]
  const batas = (z: number, x: number, y: number) => { const mx = Math.max(0, (c.width * dasar * z - ukuran.w) / 2), my = Math.max(0, (c.height * dasar * z - ukuran.h) / 2); return { z, x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) } }
  const dekat = (p: P) => { let b = -1, d = 30; titik.forEach((t, i) => { const j = Math.hypot(t[0] * s + ox - p[0], t[1] * s + oy - p[1]); if (j < d) { d = j; b = i } }); return b }
  const jepitDua = () => { const [a, b] = [...jari.current.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 } }
  const turun = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId); const p = lokal(e); jari.current.set(e.pointerId, p)
    if (jari.current.size === 2) { aksi.current = null; setSeret(null); const q = jepitDua(); mulai.current = { x: q.x, y: q.y, t: 0, gerak: true, z: v.z, d: q.d, ox: v.x, oy: v.y }; return }
    const i = geser ? dekat(p) : -1; if (i >= 0) { aksi.current = { i, dx: titik[i][0] * s + ox - p[0], dy: titik[i][1] * s + oy - p[1] }; setSeret(titik[i]) }
    mulai.current = { x: p[0], y: p[1], t: Date.now(), gerak: false, z: v.z, d: 0, ox: v.x, oy: v.y }
  }
  const gerak = (e: React.PointerEvent) => {
    if (!jari.current.has(e.pointerId)) return; const p = lokal(e), m = mulai.current; jari.current.set(e.pointerId, p); if (!m) return
    if (jari.current.size === 2) { const q = jepitDua(), z = Math.max(1, Math.min(12, m.z * (q.d / (m.d || 1)))), f = z / m.z, cx = m.x - ukuran.w / 2, cy = m.y - ukuran.h / 2; return setV(batas(z, (m.ox - cx) * f + cx + q.x - m.x, (m.oy - cy) * f + cy + q.y - m.y)) }
    if (Math.hypot(p[0] - m.x, p[1] - m.y) > 8) m.gerak = true
    if (aksi.current) { const q = jepit(keFoto([p[0] + aksi.current.dx, p[1] + aksi.current.dy])); geser!(aksi.current.i, q); setSeret(q) } else if (m.gerak && v.z > 1) setV(batas(v.z, m.ox + p[0] - m.x, m.oy + p[1] - m.y))
  }
  const naik = (e: React.PointerEvent) => { const p = lokal(e), m = mulai.current, a = aksi.current; jari.current.delete(e.pointerId); aksi.current = null; setSeret(null); if (jari.current.size) { mulai.current = null; return } if (e.type === 'pointerup' && m && !m.gerak && ketuk && !(a && geser)) { const q = keFoto(p); if (q[0] >= 0 && q[1] >= 0 && q[0] <= c.width && q[1] <= c.height) ketuk(q, dekat(p)) } }
  useEffect(() => { const l = lup.current; if (!l || !seret) return; const x = ctx2d(l), k = 3 * s * 1.2; x.fillStyle = '#000'; x.fillRect(0, 0, 220, 220); x.imageSmoothingEnabled = k * 2 < 4; const u = 220 / (k * 2); x.drawImage(c, seret[0] - u / 2, seret[1] - u / 2, u, u, 0, 0, 220, 220); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(110, 60); x.lineTo(110, 160); x.moveTo(60, 110); x.lineTo(160, 110); x.stroke(); x.strokeStyle = '#d3283a'; x.lineWidth = 2; x.stroke() }) // eslint-disable-line
  const kiri = seret && seret[0] * s + ox < ukuran.w / 2 && seret[1] * s + oy < 150
  return <div ref={kotak} className="foto-titik" style={{ aspectRatio: `${c.width} / ${c.height}`, maxHeight: tinggi }} data-testid="foto-titik" data-skala={s} data-ox={ox} data-oy={oy} onPointerDown={turun} onPointerMove={gerak} onPointerUp={naik} onPointerCancel={naik}>
    <div style={{ position: 'absolute', transformOrigin: '0 0', transform: `translate(${ox}px, ${oy}px)`, width: c.width * s, height: c.height * s }}><canvas ref={kv} style={{ width: '100%', height: '100%', display: 'block' }} /><svg viewBox={`0 0 ${c.width} ${c.height}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>{gambar?.(1 / s)}</svg></div>
    {seret && <canvas ref={lup} width={220} height={220} className="lup" style={kiri ? { right: 8 } : { left: 8 }} />}{v.z > 1.05 && !seret && <button type="button" className="btn kecil" style={{ position: 'absolute', right: 8, bottom: 8, background: '#fff', color: '#000' }} onPointerDown={e => e.stopPropagation()} onClick={() => setV({ z: 1, x: 0, y: 0 })}>Lihat utuh</button>}</div>
}
