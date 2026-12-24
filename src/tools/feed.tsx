import { useEffect, useRef, useState } from 'react'
import { AmbilBerkas, Btn, Geser, Hasil, Pilih, useKerja } from '../ui/kit'
import { ctx2d, jadiBerkas, kanvas, muatGambar } from '../lib/image'
import type { Berkas } from '../lib/files'

const POLA = { '3x3': [3, 3], '3x2': [3, 2], '3x1': [3, 1], '2x1': [2, 1], c3: [3, 1], c5: [5, 1] } as const
export default function Feed() {
  const [a, setA] = useState<{ c: HTMLCanvasElement; nama: string } | null>(null), [pola, setPola] = useState<keyof typeof POLA>('3x3'), [rasio, setRasio] = useState(1), [zoom, setZoom] = useState(1), [pos, setPos] = useState({ x: .5, y: .5 }), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), ref = useRef<HTMLCanvasElement>(null), seret = useRef<[number, number] | null>(null)
  const [kol, bar] = POLA[pola], carousel = pola[0] === 'c', R = (kol * rasio) / bar
  const area = () => { const { width: W, height: H } = a!.c, w = Math.min(W, H * R) / zoom, h = w / R; return { w, h, x: Math.max(0, Math.min(W - w, pos.x * W - w / 2)), y: Math.max(0, Math.min(H - h, pos.y * H - h / 2)) } }
  useEffect(() => { if (!a || !ref.current) return; const g = area(), c = ref.current; c.width = 900; c.height = 900 / R; const x = c.getContext('2d')!; x.drawImage(a.c, g.x, g.y, g.w, g.h, 0, 0, c.width, c.height); x.strokeStyle = '#fff'; x.lineWidth = 5; for (let i = 1; i < kol; i++) { x.beginPath(); x.moveTo((i * 900) / kol, 0); x.lineTo((i * 900) / kol, c.height); x.stroke() } for (let j = 1; j < bar; j++) { x.beginPath(); x.moveTo(0, (j * c.height) / bar); x.lineTo(900, (j * c.height) / bar); x.stroke() } setJadi([]) }, [a, pola, rasio, zoom, pos]) // eslint-disable-line
  if (!a) return k.bar ?? <AmbilBerkas terima={['gambar']} on={([f]) => k.jalan('Membuka foto', async () => setA({ c: await muatGambar(f), nama: f.name }))} label="Pilih foto" />
  const buat = () => k.jalan('Memotong', async () => { const g = area(), o: Berkas[] = [], n = kol * bar, W = 1080, H = Math.round(1080 / rasio); for (let i = 0; i < n; i++) { const X = i % kol, Y = Math.floor(i / kol), c = kanvas(W, H), x = ctx2d(c); x.imageSmoothingQuality = 'high'; x.drawImage(a.c, g.x + (X * g.w) / kol, g.y + (Y * g.h) / bar, g.w / kol, g.h / bar, 0, 0, W, H); o.push(await jadiBerkas(c, carousel ? 'geser' : 'unggah', `-${String(carousel ? i + 1 : n - i).padStart(2, '0')}`, 'image/jpeg', .94)) } setJadi(carousel ? o : o.reverse()) })
  return <>
    <div className="panggung"><canvas ref={ref} aria-label="Geser untuk mengatur potongan" style={{ cursor: 'move' }} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seret.current = [e.clientX, e.clientY] }} onPointerUp={() => { seret.current = null }} onPointerMove={e => { if (!seret.current) return; const r = e.currentTarget.getBoundingClientRect(), g = area(), dx = ((e.clientX - seret.current[0]) / r.width) * g.w, dy = ((e.clientY - seret.current[1]) / r.height) * g.h; seret.current = [e.clientX, e.clientY]; setPos({ x: (g.x + g.w / 2 - dx) / a.c.width, y: (g.y + g.h / 2 - dy) / a.c.height }) }} /></div>
    <div className="kotak"><Pilih label="Pola" value={pola} on={setPola} opsi={[['3x3', 'Grid 3 × 3'], ['3x2', '3 × 2'], ['3x1', '3 × 1'], ['c3', 'Carousel 3'], ['c5', 'Carousel 5'], ['2x1', '2 × 1']]} /><Pilih label="Bentuk tiap potong" value={rasio} on={setRasio} opsi={[[1, 'Persegi 1:1'], [.8, 'Potret 4:5'], [.75, 'Potret 3:4']]} /><Geser label="Perbesar" value={zoom} on={setZoom} min={1} max={4} step={.02} tampil={`${Math.round(zoom * 100)}%`} /></div>
    {k.bar ?? <Btn jenis="utama" penuh onClick={buat}>Potong jadi {kol * bar}</Btn>}
    <Hasil files={jadi} dari="feed" info={carousel ? 'Unggah berurutan dari 01 dalam satu kiriman.' : 'Unggah satu per satu mulai dari nomor 01, supaya susunannya pas di profil.'} />
  </>
}
