import { useEffect, useRef, useState } from 'react'
import { ArrowUUpLeft } from '@phosphor-icons/react'
import { Btn, Geser, Pilih } from './kit'
import { ctx2d, kanvas } from '../lib/image'

/** Memperbaiki masker dengan jari: hapus sisa latar atau pulihkan bagian yang ikut hilang. */
export function KuasMasker({ asli, mask, on }: { asli: HTMLCanvasElement; mask: HTMLCanvasElement; on: (m: HTMLCanvasElement) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), M = useRef(mask), undo = useRef<HTMLCanvasElement[]>([]), [mode, setMode] = useState<'hapus' | 'pulih'>('hapus'), [uk, setUk] = useState(5), [n, setN] = useState(0), titik = useRef<[number, number] | null>(null)
  const S = Math.min(1, 900 / Math.max(asli.width, asli.height)), kecil = useRef<HTMLCanvasElement | null>(null)
  if (!kecil.current) { kecil.current = kanvas(asli.width * S, asli.height * S); ctx2d(kecil.current).drawImage(asli, 0, 0, kecil.current.width, kecil.current.height) }
  const lukis = () => { const c = ref.current!, x = c.getContext('2d')!, k = kecil.current!; c.width = k.width; c.height = k.height; x.drawImage(M.current, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.drawImage(k, 0, 0); x.globalCompositeOperation = 'destination-over'; x.globalAlpha = mode === 'pulih' ? .35 : .12; x.drawImage(k, 0, 0); x.globalAlpha = 1 }
  useEffect(lukis, [mode, n]) // eslint-disable-line
  const pos = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * asli.width, ((e.clientY - r.top) / r.height) * asli.height] }
  const goresan = (a: [number, number], b: [number, number]) => { const x = ctx2d(M.current); x.save(); x.globalCompositeOperation = mode === 'hapus' ? 'destination-out' : 'source-over'; x.lineCap = 'round'; x.lineWidth = (uk / 100) * Math.max(asli.width, asli.height); x.strokeStyle = '#000'; x.beginPath(); x.moveTo(...a); x.lineTo(b[0] + .01, b[1]); x.stroke(); x.restore(); lukis() }
  return <div className="kotak"><Pilih berjudul label="Mode kuas" value={mode} on={setMode} opsi={[['hapus', 'Hapus sisa latar'], ['pulih', 'Pulihkan objek']]} />
    <div className="panggung catur"><canvas ref={ref} aria-label="Bidang kuas" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); const s = kanvas(asli.width, asli.height); ctx2d(s).drawImage(M.current, 0, 0); undo.current = [...undo.current, s].slice(-6); const p = pos(e); titik.current = p; goresan(p, p) }} onPointerMove={e => { if (!titik.current) return; const p = pos(e); goresan(titik.current, p); titik.current = p }} onPointerUp={() => { titik.current = null; setN(n + 1); const s = kanvas(asli.width, asli.height); ctx2d(s).drawImage(M.current, 0, 0); on(s) }} onPointerCancel={() => { titik.current = null }} /></div>
    <Geser label="Ukuran kuas" value={uk} on={setUk} min={1} max={15} tampil={String(uk)} /><Btn ikon={ArrowUUpLeft} disabled={!undo.current.length} onClick={() => { const s = undo.current.pop(); if (s) { M.current = s; setN(n + 1); on(s) } }}>Urungkan</Btn></div>
}
