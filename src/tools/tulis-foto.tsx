import { useEffect, useRef, useState } from 'react'
import { Plus, X } from '@phosphor-icons/react'
import { AmbilBerkas, Area, Btn, Geser, Hasil, IkonBtn, Kolom, Pilih, useKerja } from '../ui/kit'
import { ctx2d, jadiBerkas, kanvas, muatGambar } from '../lib/image'
import type { Berkas } from '../lib/files'

interface T { t: string; x: number; y: number; uk: number; w: string; g: 'tepi' | 'kotak' | 'polos' }
const BARU: T = { t: '', x: .5, y: .82, uk: 8, w: '#ffffff', g: 'tepi' }, WARNA = [['#ffffff', 'Putih'], ['#111111', 'Hitam'], ['#ffd426', 'Kuning'], ['#e0263c', 'Merah'], ['#1d5fd0', 'Biru'], ['#138a4b', 'Hijau']] as const, gelap = (w: string) => ['#111111', '#e0263c', '#1d5fd0', '#138a4b'].includes(w)
/** Mengembalikan kotak tiap tulisan (bagian 0..1), supaya bisa dipilih dengan ketukan. */
function lukis(c: HTMLCanvasElement, foto: HTMLCanvasElement, l: T[], W: number) {
  const s = Math.min(1, W / foto.width); c.width = foto.width * s; c.height = foto.height * s; const x = ctx2d(c); x.drawImage(foto, 0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'
  return l.map(o => { const u = (o.uk / 100) * Math.min(c.width, c.height * 1.2), baris: string[] = []; x.font = `800 ${u}px system-ui, sans-serif`
    for (const p of (o.t || 'Tulisanmu').split('\n')) { let b = ''; for (const k of p.split(' ')) { const n = b ? b + ' ' + k : k; if (b && x.measureText(n).width > c.width * .92) { baris.push(b); b = k } else b = n } baris.push(b) }
    const lb = Math.max(...baris.map(b => x.measureText(b).width)), t = u * 1.18, X = o.x * c.width, Y0 = o.y * c.height - ((baris.length - 1) * t) / 2
    baris.forEach((b, i) => { const Y = Y0 + i * t, w = x.measureText(b).width; if (o.g === 'kotak') { x.fillStyle = o.w; x.fillRect(X - w / 2 - u * .28, Y - t / 2, w + u * .56, t + .5); x.fillStyle = gelap(o.w) ? '#fff' : '#111' } else { if (o.g === 'tepi') { x.strokeStyle = gelap(o.w) ? '#fff' : '#111'; x.lineWidth = u * .16; x.strokeText(b, X, Y) } x.fillStyle = o.w } x.fillText(b, X, Y) })
    return { x: o.x, y: o.y, w: (lb + u) / c.width, h: (baris.length * t + u * .4) / c.height } })
}
export default function TulisFoto() {
  const [f, setF] = useState<{ c: HTMLCanvasElement; nama: string } | null>(null), [l, setL] = useState<T[]>([BARU]), [i, setI] = useState(0), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), ref = useRef<HTMLCanvasElement>(null), kotak = useRef<{ x: number; y: number; w: number; h: number }[]>([]), seret = useRef<[number, number] | null>(null), o = l[i] ?? l[0], ubah = (g: Partial<T>) => setL(a => a.map((y, j) => (j === i ? { ...y, ...g } : y)))
  useEffect(() => { if (f && ref.current) kotak.current = lukis(ref.current, f.c, l, 1000); setJadi([]) }, [f, l])
  if (!f) return k.bar ?? <AmbilBerkas terima={['gambar']} kamera on={([x]) => k.jalan('Membuka foto', async () => { setF({ c: await muatGambar(x, 4000), nama: x.name }); setL([BARU]); setI(0) })} label="Pilih foto" />
  const p = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] }
  return <><div className="panggung"><canvas ref={ref} aria-label="Geser tulisan ke tempat yang kamu mau" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); const q = p(e), n = kotak.current.findLastIndex(b => Math.abs(q[0] - b.x) < b.w / 2 && Math.abs(q[1] - b.y) < b.h / 2); if (n >= 0) setI(n); seret.current = q }} onPointerMove={e => { if (!seret.current) return; const q = p(e), [a, b] = seret.current; seret.current = q; ubah({ x: Math.max(0, Math.min(1, o.x + q[0] - a)), y: Math.max(0, Math.min(1, o.y + q[1] - b)) }) }} onPointerUp={() => { seret.current = null }} onPointerCancel={() => { seret.current = null }} /></div>
    <div className="kotak"><Kolom label={l.length > 1 ? `Tulisan ${i + 1} dari ${l.length}` : 'Tulisan'} hint="Geser di foto untuk memindahkannya."><Area rows={2} value={o.t} on={t => ubah({ t })} placeholder="Tulisanmu" /></Kolom><Geser label="Ukuran" value={o.uk} on={uk => ubah({ uk })} min={3} max={25} step={.5} tampil={`${o.uk}`} /><Pilih label="Warna" value={o.w} on={w => ubah({ w })} opsi={WARNA} /><Pilih label="Gaya" value={o.g} on={g => ubah({ g })} opsi={[['tepi', 'Bertepi'], ['kotak', 'Berlatar'], ['polos', 'Polos']]} /><div className="aksi"><Btn ikon={Plus} onClick={() => { setL([...l, { ...o, t: '', y: .15 }]); setI(l.length) }}>Tulisan lain</Btn>{l.length > 1 && <IkonBtn ikon={X} label="Hapus tulisan ini" onClick={() => { setL(l.filter((_, j) => j !== i)); setI(0) }} />}</div></div>
    {k.bar ?? <div className="aksi"><Btn onClick={() => setF(null)}>Foto lain</Btn><Btn jenis="utama" disabled={l.every(x => !x.t.trim())} onClick={() => k.jalan('Menulis', async () => { const c = kanvas(1, 1); lukis(c, f.c, l.filter(x => x.t.trim()), 4000); setJadi([await jadiBerkas(c, f.nama, '-tulis')]) })}>Selesai</Btn></div>}<Hasil files={jadi} dari="tulis-foto" /></>
}
