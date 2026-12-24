import { useEffect, useRef, useState } from 'react'
import { ArrowClockwise, ArrowDown, ArrowUp, Trash } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, Hasil, IkonBtn, Kanvas, Pilih, Teks, Kolom, useKerja } from '../ui/kit'
import { muatGambar, putar, ubahUkuran } from '../lib/image'
import { deteksi, filter, luruskan, SUDUT_AWAL, type Filter, type Sudut } from '../lib/scan'
import { halamanGambar, jadiPdf, PDFDocument } from '../lib/pdf'
import { jadiBerkas } from '../lib/image'
import type { Berkas } from '../lib/files'
import { stamp } from '../lib/format'
import { uid } from '../lib/store'

interface Hlm { id: string; asli: HTMLCanvasElement; sudut: Sudut; ketemu: boolean; filter: Filter; rot: number; jadi: HTMLCanvasElement }
const proses = (h: Omit<Hlm, 'jadi'>): Hlm => ({ ...h, jadi: putar(filter(luruskan(h.asli, h.sudut), h.filter), h.rot) })
const FILTER = [['cerah', 'Bersih'], ['hp', 'Hitam putih'], ['abu', 'Abu-abu'], ['asli', 'Asli']] as const

/** Empat sudut yang bisa digeser, dengan kaca pembesar supaya ujung kertas tidak tertutup jari. */
function AturSudut({ h, on }: { h: Hlm; on: (s: Sudut) => void }) {
  const ref = useRef<HTMLDivElement>(null), lup = useRef<HTMLCanvasElement>(null), [s, setS] = useState(h.sudut), [aktif, setAktif] = useState<number | null>(null)
  const [kecil] = useState(() => { const k = 1100 / Math.max(h.asli.width, h.asli.height); return k < 1 ? ubahUkuran(h.asli, h.asli.width * k, h.asli.height * k) : h.asli })
  useEffect(() => { if (aktif === null || !lup.current) return; const x = lup.current.getContext('2d')!, [a, b] = s[aktif], R = 55; x.fillStyle = '#15181a'; x.fillRect(0, 0, 220, 220); x.drawImage(kecil, a * kecil.width - R, b * kecil.height - R, 2 * R, 2 * R, 0, 0, 220, 220); x.strokeStyle = '#ffd23c'; x.lineWidth = 3; x.beginPath(); x.moveTo(110, 80); x.lineTo(110, 140); x.moveTo(80, 110); x.lineTo(140, 110); x.stroke() }, [s, aktif, kecil])
  const geser = (e: React.PointerEvent) => { if (aktif === null) return; const r = ref.current!.getBoundingClientRect(), p: [number, number] = [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; setS(o => o.map((q, i) => (i === aktif ? p : q)) as Sudut) }
  return <div className="panggung" style={{ overflow: 'visible' }}><div ref={ref} style={{ position: 'relative' }} onPointerMove={geser} onPointerUp={() => { if (aktif !== null) { setAktif(null); on(s) } }} onPointerCancel={() => setAktif(null)}>
    <Kanvas c={kecil} />
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}><path d={`M0 0H1V1H0Z M${s.map(p => p.join(' ')).join('L')}Z`} fill="rgb(0 0 0 / .5)" fillRule="evenodd" /><polygon points={s.map(p => p.join(',')).join(' ')} fill="none" stroke="#ffd23c" strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>
    {s.map((p, i) => <button type="button" key={i} aria-label={`Sudut ${['kiri atas', 'kanan atas', 'kanan bawah', 'kiri bawah'][i]}`} style={{ position: 'absolute', left: `${p[0] * 100}%`, top: `${p[1] * 100}%`, width: 48, height: 48, margin: -24, padding: 0, touchAction: 'none', display: 'grid', placeItems: 'center' }}
      onPointerDown={e => { ref.current!.setPointerCapture(e.pointerId); setAktif(i) }}
      onKeyDown={e => { const d = { ArrowLeft: [-.01, 0], ArrowRight: [.01, 0], ArrowUp: [0, -.01], ArrowDown: [0, .01] }[e.key]; if (d) { e.preventDefault(); const n = s.map((q, k) => (k === i ? [Math.min(1, Math.max(0, q[0] + d[0])), Math.min(1, Math.max(0, q[1] + d[1]))] : q)) as Sudut; setS(n); on(n) } }}><span style={{ width: 24, height: 24, borderRadius: 12, background: '#ffd23c', border: '3px solid #15181a' }} /></button>)}
    {aktif !== null && <canvas ref={lup} width={220} height={220} style={{ position: 'absolute', width: 110, height: 110, borderRadius: 55, border: '3px solid #ffd23c', top: 8, [s[aktif][0] < .5 ? 'right' : 'left']: 8 }} />}
  </div></div>
}

export default function Pindai() {
  const [hlm, setHlm] = useState<Hlm[]>([]), [kini, setKini] = useState<string | null>(null), [nama, setNama] = useState('Pindaian ' + stamp().slice(0, 8)), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const h = hlm.find(x => x.id === kini)
  const tambah = (fs: File[]) => k.jalan('Mencari tepi kertas', async maju => {
    for (const [i, f] of fs.entries()) { const asli = await muatGambar(f, 3000), s = deteksi(asli), n = proses({ id: uid(), asli, sudut: s ?? SUDUT_AWAL, ketemu: !!s, filter: 'cerah', rot: 0 }); setHlm(o => [...o, n]); setKini(n.id); maju((i + 1) / fs.length); await new Promise(r => setTimeout(r)) }
    setJadi([])
  })
  const ubah = (p: Partial<Hlm>) => k.jalan('Merapikan halaman', async () => { setHlm(o => o.map(x => (x.id === kini ? proses({ ...x, ...p }) : x))); setJadi([]) })
  const pindah = (d: number) => setHlm(o => { const i = o.findIndex(x => x.id === kini), j = i + d; if (j < 0 || j >= o.length) return o; const n = [...o];[n[i], n[j]] = [n[j], n[i]]; return n })
  const buat = (sbg: 'pdf' | 'jpg') => k.jalan('Menyusun berkas', async maju => {
    if (sbg === 'jpg') { const r: Berkas[] = []; for (const [i, x] of hlm.entries()) r.push(await jadiBerkas(x.jadi, nama, hlm.length > 1 ? `-${i + 1}` : '')); setJadi(r); return }
    const d = await PDFDocument.create(); for (const [i, x] of hlm.entries()) { await halamanGambar(d, x.jadi, { ukuran: 'a4', tepi: 0, q: .82 }); maju((i + 1) / hlm.length) }
    setJadi([{ name: (nama || 'Pindaian') + '.pdf', blob: await jadiPdf(d) }])
  })
  if (!hlm.length) return <>{k.bar ?? <AmbilBerkas terima={['gambar']} banyak kamera on={tambah} label="Pilih foto dokumen" />}<Catatan>Letakkan kertas di atas alas yang warnanya lebih gelap. Tepinya akan ketemu sendiri, dan bayangan dihapus otomatis.</Catatan></>
  return <>
    <div className="gulir" style={{ margin: 0, padding: 0 }}>{hlm.map((x, i) => <button type="button" key={x.id} className="hlm" style={{ width: 78, flex: 'none' }} aria-pressed={x.id === kini} aria-label={`Halaman ${i + 1}`} onClick={() => setKini(x.id)}><Kanvas c={x.jadi} /><span>{i + 1}</span></button>)}</div>
    <AmbilBerkas ringkas banyak kamera terima={['gambar']} on={tambah} label="Tambah halaman" />
    {h && <div className="kotak">
      {!h.ketemu && <Catatan awas>Tepi kertas tidak ketemu di foto ini. Geser empat titik kuning ke sudut kertas.</Catatan>}
      <AturSudut key={h.id} h={h} on={s => ubah({ sudut: s, ketemu: true })} />
      <Pilih label="Tampilan" opsi={FILTER} value={h.filter} on={f => ubah({ filter: f })} />
      <div className="panggung"><Kanvas c={h.jadi} /></div>
      <div className="aksi kiri"><IkonBtn ikon={ArrowClockwise} label="Putar" onClick={() => ubah({ rot: h.rot + 1 })} /><IkonBtn ikon={ArrowUp} label="Majukan halaman" onClick={() => pindah(-1)} /><IkonBtn ikon={ArrowDown} label="Mundurkan halaman" onClick={() => pindah(1)} /><IkonBtn ikon={Trash} label="Hapus halaman" onClick={() => { const n = hlm.filter(x => x.id !== kini); setHlm(n); setKini(n[0]?.id ?? null) }} /></div>
    </div>}
    <Kolom label="Nama berkas"><Teks value={nama} on={setNama} /></Kolom>
    {k.bar ?? <div className="aksi"><Btn jenis="utama" onClick={() => buat('pdf')}>Jadikan PDF</Btn><Btn onClick={() => buat('jpg')}>Jadikan JPG</Btn></div>}
    <Hasil files={jadi} dari="pindai" />
  </>
}
