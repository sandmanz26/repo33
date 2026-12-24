import { useEffect, useRef, useState } from 'react'
import { ArrowsOutCardinal, CaretLeft, CaretRight, PencilSimple, Trash } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Geser, Hasil, IkonBtn, Kanvas, Lembar, Teks, Kolom, useKerja } from '../ui/kit'
import { SANDI_SAMA, bukaPdf, bersihTeks, gambarHalaman, jadiPdf, muatPdf, StandardFonts, rgb, type Terbuka } from '../lib/pdf'
import { fromB64 } from '../lib/crypto'
import { namaDasar, type Berkas } from '../lib/files'
import { tgl, ymd } from '../lib/format'
import { sisipkan, uid, useStored } from '../lib/store'
import { kabar, tanya, terhapus } from '../ui/dialog'

interface Cap { id: string; hlm: number; x: number; y: number; w: number; png?: string; rasio?: number; teks?: string }

export function PapanTtd({ on }: { on: (png: string, rasio: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), garis = useRef<[number, number][][]>([]), [ada, setAda] = useState(false), [warna, setWarna] = useState('#12245c')
  const gambar = (x: CanvasRenderingContext2D, col: string) => { x.strokeStyle = x.fillStyle = col; x.lineCap = x.lineJoin = 'round'; for (const g of garis.current) { if (g.length < 3) { x.beginPath(); x.arc(g[0][0], g[0][1], 3, 0, 7); x.fill(); continue } for (let i = 1; i < g.length - 1; i++) { const a = g[i - 1], b = g[i], c = g[i + 1], v = Math.hypot(c[0] - a[0], c[1] - a[1]); x.lineWidth = Math.max(2.2, 6.5 - v * .09); x.beginPath(); x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.quadraticCurveTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2); x.stroke() } } }
  const lukis = () => { const c = ref.current!, x = c.getContext('2d')!; x.clearRect(0, 0, c.width, c.height); gambar(x, warna) }
  useEffect(lukis, [warna]) // eslint-disable-line
  const pos = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 900, ((e.clientY - r.top) / r.height) * 420] }
  const pakai = () => {
    const p = garis.current.flat(), x0 = Math.min(...p.map(a => a[0])) - 10, y0 = Math.min(...p.map(a => a[1])) - 10, x1 = Math.max(...p.map(a => a[0])) + 10, y1 = Math.max(...p.map(a => a[1])) + 10
    const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; const x = c.getContext('2d')!; x.translate(-x0, -y0); gambar(x, warna); on(c.toDataURL('image/png'), c.width / c.height)
  }
  return <><canvas ref={ref} width={900} height={420} data-testid="papan" style={{ width: '100%', background: '#fff', borderRadius: 10, border: '1.5px solid var(--garis)', touchAction: 'none' }} aria-label="Bidang tanda tangan"
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); garis.current.push([pos(e)]); setAda(true); lukis() }} onPointerMove={e => { if (!e.buttons) return; garis.current.at(-1)?.push(pos(e)); lukis() }} />
    <div className="warna-pil">{[['#12245c', 'Biru tua'], ['#111111', 'Hitam'], ['#a81c2b', 'Merah']].map(([w, n]) => <button type="button" key={w} style={{ background: w }} aria-label={n} aria-pressed={w === warna} onClick={() => setWarna(w)} />)}</div>
    <div className="aksi"><Btn onClick={() => { garis.current = []; setAda(false); lukis() }}>Ulangi</Btn><Btn jenis="utama" disabled={!ada} onClick={pakai}>Pakai tanda tangan</Btn></div></>
}

/** Lebar tulisan 12 pt sebagai bagian dari lebar halaman A4. */
const lebarTeks = (s: string) => { const x = document.createElement('canvas').getContext('2d')!; x.font = '12px Helvetica, Arial, sans-serif'; return Math.min(.9, Math.max(.06, x.measureText(s).width / 595)) }
export default function TandaTangan() {
  const [t, setT] = useState<Terbuka | null>(null), [no, setNo] = useState(1), [c, setC] = useState<HTMLCanvasElement | null>(null), [cap, setCap] = useState<Cap[]>([]), [pil, setPil] = useState<string | null>(null), [papan, setPapan] = useState(false), [teks, setTeks] = useState<string | null>(null)
  const [ttd, setTtd] = useStored<{ png: string; rasio: number }[]>('ttd', []), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), area = useRef<HTMLDivElement>(null), seret = useRef<{ id: string; dx: number; dy: number; mode: 'geser' | 'ukur' } | null>(null)
  useEffect(() => { if (t) { let ok = true; gambarHalaman(t.view, no, 1100).then(c => ok && setC(c)); return () => { ok = false } } }, [t, no])
  if (!t) return k.bar ?? <AmbilBerkas terima={['pdf']} on={([f]) => k.jalan('Membuka PDF', async () => setT(await bukaPdf(f)))} />
  // Benda baru dibuat muat di halaman dan tidak menumpuk di atas yang sudah ada.
  const tambah = (p: Partial<Cap>) => { const w = Math.min(.9, p.w ?? .3), sama = cap.filter(q => q.hlm === no), n: Cap = { id: uid(), hlm: no, ...p, w, x: Math.max(.02, Math.min(.55, .96 - w)), y: 0 }; let y = .7; while (y > .06 && sama.some(q => Math.abs(q.y - y) < .085)) y -= .09; n.y = y; setCap(o => [...o, n]); setPil(n.id); setJadi([]) }
  const ubah = (id: string, p: Partial<Cap>) => { setCap(o => o.map(x => (x.id === id ? { ...x, ...p } : x))); setJadi([]) }
  const gerak = (e: React.PointerEvent) => { const s = seret.current; if (!s) return; const r = area.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, q = cap.find(a => a.id === s.id)!; if (s.mode === 'geser') ubah(s.id, { x: Math.min(.98, Math.max(-.02, x - s.dx)), y: Math.min(.98, Math.max(-.01, y - s.dy)) }); else ubah(s.id, { w: Math.min(1, Math.max(.05, x - q.x)) }) }
  const simpan = () => k.jalan('Membubuhkan', async () => {
    const d = await muatPdf(t), f = await d.embedFont(StandardFonts.Helvetica)
    for (const q of cap) {
      const p = d.getPage(q.hlm - 1), rot = ((p.getRotation().angle % 360) + 360) % 360, { x: ox, y: oy, width: W, height: H } = p.getCropBox(), lw = rot % 180 ? H : W, lh = rot % 180 ? W : H
      // Posisi di layar → koordinat halaman, termasuk halaman yang disimpan dalam keadaan berputar.
      const titik = (u: number, v: number) => { const X = u * lw, Y = v * lh; return rot === 90 ? { x: ox + Y, y: oy + X } : rot === 180 ? { x: ox + W - X, y: oy + Y } : rot === 270 ? { x: ox + W - Y, y: oy + H - X } : { x: ox + X, y: oy + H - Y } }
      const rotate = { type: 'degrees', angle: rot } as never
      if (q.png) { const im = await d.embedPng(fromB64(q.png.split(',')[1])), w = q.w * lw, h = w / q.rasio!; p.drawImage(im, { ...titik(q.x, q.y + h / lh), width: w, height: h, rotate }) }
      else { const s = bersihTeks(q.teks!, f), size = (q.w * lw) / Math.max(.1, f.widthOfTextAtSize(s, 1)); p.drawText(s, { ...titik(q.x, q.y + (size * 1.02) / lh), size, font: f, color: rgb(.07, .08, .1), rotate }) }
    }
    setJadi([{ name: namaDasar(t.name) + '-ttd.pdf', blob: await jadiPdf(d, t) }])
  })
  const p = cap.find(x => x.id === pil)
  return <>
    <div className="aksi kiri" style={{ justifyContent: 'space-between', alignItems: 'center' }}><IkonBtn ikon={CaretLeft} label="Halaman sebelumnya" disabled={no === 1} onClick={() => { setNo(no - 1); setPil(null) }} /><b>Halaman {no} dari {t.view.numPages}</b><IkonBtn ikon={CaretRight} label="Halaman berikutnya" disabled={no === t.view.numPages} onClick={() => { setNo(no + 1); setPil(null) }} /></div>
    <div className="panggung" style={{ touchAction: pil ? 'none' : 'auto' }}>{c && <div ref={area} data-testid="halaman" style={{ position: 'relative' }} onPointerMove={gerak} onPointerUp={() => { seret.current = null }} onPointerDown={e => { if (e.target instanceof HTMLCanvasElement) setPil(null) }}>
      <Kanvas c={c} />
      {cap.filter(q => q.hlm === no).map(q => <div key={q.id} style={{ position: 'absolute', left: q.x * 100 + '%', top: q.y * 100 + '%', width: q.w * 100 + '%', outline: q.id === pil ? '2px solid #1d4f9e' : '1px dashed #1d4f9e88', touchAction: 'none', cursor: 'move' }}
        onPointerDown={e => { e.stopPropagation(); area.current!.setPointerCapture(e.pointerId); const r = area.current!.getBoundingClientRect(); setPil(q.id); seret.current = { id: q.id, dx: (e.clientX - r.left) / r.width - q.x, dy: (e.clientY - r.top) / r.height - q.y, mode: 'geser' } }}>
        {q.png ? <img src={q.png} alt="Tanda tangan" draggable={false} style={{ width: '100%', maxHeight: 'none' }} /> : <svg viewBox={`0 0 100 ${100 / Math.max(1, q.teks!.length * .5)}`} style={{ display: 'block', width: '100%' }}><text x="0" y="88%" textLength="100" lengthAdjust="spacingAndGlyphs" fontFamily="Helvetica, Arial, sans-serif" fontSize={100 / Math.max(1, q.teks!.length * .5)} fill="#12141a">{q.teks}</text></svg>}
        {q.id === pil && <span role="presentation" style={{ position: 'absolute', right: -20, bottom: -20, width: 40, height: 40, display: 'grid', placeItems: 'center', touchAction: 'none' }} onPointerDown={e => { e.stopPropagation(); area.current!.setPointerCapture(e.pointerId); seret.current = { id: q.id, dx: 0, dy: 0, mode: 'ukur' } }}><i style={{ background: '#1d4f9e', color: '#fff', borderRadius: 12, padding: 4, display: 'grid' }}><ArrowsOutCardinal size={16} weight="bold" /></i></span>}
      </div>)}
    </div>}</div>
    {p && <div className="kotak"><Geser label="Ukuran" value={Math.round(p.w * 100)} min={5} max={100} on={v => ubah(p.id, { w: v / 100 })} tampil={`${Math.round(p.w * 100)}%`} /><div className="aksi kiri"><Btn kecil ikon={Trash} onClick={() => { setCap(o => o.filter(x => x.id !== p.id)); setPil(null); terhapus('Dihapus dari halaman', () => setCap(o => sisipkan(o, p, o.length))) }}>Hapus</Btn>{t.view.numPages > 1 && <Btn kecil onClick={() => { setCap(o => [...o, ...Array.from({ length: t.view.numPages }, (_, i) => i + 1).filter(n => n !== p.hlm).map(n => ({ ...p, id: uid(), hlm: n }))]); kabar('Disalin ke semua halaman') }}>Salin ke semua halaman</Btn>}</div></div>}
    <div className="kotak"><h2>Tambahkan</h2>
      {ttd.length > 0 && <div className="aksi kiri">{ttd.map((s, i) => <span key={i} style={{ position: 'relative' }}><button type="button" aria-label={`Pakai tanda tangan ${i + 1}`} onClick={() => tambah(s)} style={{ background: '#fff', borderRadius: 9, border: '1.5px solid var(--garis)', width: 128, height: 64, padding: 6 }}><img src={s.png} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></button><IkonBtn ikon={Trash} label={`Hapus tanda tangan ${i + 1}`} onClick={async () => { if (await tanya({ judul: 'Hapus tanda tangan ini?', isi: 'PDF yang sudah ditandatangani tidak berubah.', ya: 'Hapus', bahaya: true })) setTtd(o => o.filter((_, j) => j !== i)) }} /></span>)}</div>}
      <div className="aksi kiri"><Btn kecil ikon={PencilSimple} onClick={() => setPapan(true)}>Tanda tangan baru</Btn><Btn kecil onClick={() => setTeks('')}>Teks</Btn><Btn kecil onClick={() => tambah({ teks: tgl(ymd(), { day: 'numeric', month: 'long', year: 'numeric' }), w: lebarTeks(tgl(ymd(), { day: 'numeric', month: 'long', year: 'numeric' })) })}>Tanggal hari ini</Btn></div></div>
    {k.bar ?? <Btn jenis="utama" penuh disabled={!cap.length} onClick={simpan}>Simpan PDF</Btn>}
    <Hasil files={jadi} dari="tanda-tangan" info={t.sandi && SANDI_SAMA} />
    <Lembar buka={papan} tutup={() => setPapan(false)} judul="Tanda tangan"><PapanTtd on={(png, rasio) => { setTtd(o => [...o, { png, rasio }].slice(-4)); tambah({ png, rasio }); setPapan(false) }} /></Lembar>
    <Lembar buka={teks !== null} tutup={() => setTeks(null)} judul="Tambah teks"><Kolom label="Tulisan"><Teks value={teks ?? ''} on={setTeks} placeholder="Nama terang, jabatan, NIP" autoFocus /></Kolom><Btn jenis="utama" disabled={!teks?.trim()} onClick={() => { tambah({ teks: teks!.trim(), w: lebarTeks(teks!.trim()) }); setTeks(null) }}>Tambahkan</Btn></Lembar>
  </>
}
