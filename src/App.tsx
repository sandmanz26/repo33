import { Activity, Component, Suspense, useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, CalendarDots, Dresser, GearSix, Info, PushPin } from '@phosphor-icons/react'
import { ALAT, cariAlat, warnaKat } from './catalog'
import { kembali, pergi, useRute } from './lib/router'
import { useStored, setVal, getVal, utuh } from './lib/store'
import { adaTitipan, native } from './lib/files'
import { DialogHost } from './ui/dialog'
import { Btn, IkonBtn, Lembar } from './ui/kit'
import { Rumah } from './Rumah'
import { HariIni } from './HariIni'
import { Atur } from './Atur'
import { Masuk } from './Masuk'
import { Berjalan } from './Berjalan'

class Pagar extends Component<{ children: ReactNode }, { e: Error | null }> {
  state = { e: null as Error | null }
  static getDerivedStateFromError(e: Error) { return { e } }
  render() {
    if (!this.state.e) return this.props.children
    const muat = /dynamically imported|Failed to fetch|Importing a module/i.test(this.state.e.message)
    return <div className="kotak"><h2>{muat ? 'Alat ini belum terunduh' : 'Alat ini tersandung'}</h2><p className="redup">{muat ? 'Sambungkan internet sekali, lalu coba lagi. Setelah itu alat ini jalan tanpa internet.' : 'Datamu aman. Coba buka ulang alatnya.'}</p>{!muat && <p className="redup kecil-teks">{this.state.e.message}</p>}<Btn jenis="utama" onClick={() => location.reload()}>Coba lagi</Btn></div>
  }
}

/* Alat yang memegang berkas setengah jadi tetap hidup setelah ditinggal, supaya satu sentuhan "kembali"
   tidak menghapus dua puluh halaman pindaian. Dibatasi dua karena isinya gambar besar di memori. */
const TAHAN = new Set(['pindai', 'gabung', 'atur', 'kompres-pdf', 'tanda-tangan', 'pdf-gambar', 'kunci-pdf', 'cap-pdf', 'teks', 'kompres-foto', 'pas-foto', 'hapus-latar', 'sensor', 'cap-ktp', 'feed', 'kolase', 'tulis-foto', 'foto-utuh', 'foto-video', 'kompres-video', 'potong-audio'])
interface Buka { id: string; n: number; balik: boolean }
let nomor = 0
function Alatan({ id }: { id: string | null }) {
  const [l, setL] = useState<Buka[]>([]), [lalu, setLalu] = useState<string | null>(null)
  if (lalu !== id) {
    setLalu(id)
    const ada = l.find(x => x.id === id), sisa = l.filter(x => x.id !== id && TAHAN.has(x.id))
    // Kalau ada berkas titipan dari alat lain, alat dibuka baru supaya berkas itu yang dikerjakan.
    setL(id ? [...sisa.slice(-1), ada && !adaTitipan() ? { ...ada, balik: true } : { id, n: ++nomor, balik: false }] : sisa)
  }
  return l.map(x => <Activity key={x.id + x.n} mode={x.id === id ? 'visible' : 'hidden'}><LayarAlat id={x.id} balik={x.balik} baru={() => setL(o => o.map(y => (y.id === x.id ? { id: x.id, n: ++nomor, balik: false } : y)))} /></Activity>)
}

function LayarAlat({ id, balik, baru }: { id: string; balik: boolean; baru: () => void }) {
  const a = cariAlat(id), [sematan, setSematan] = useStored<string[]>('sematan', []), [info, setInfo] = useState(false)
  useEffect(() => { if (!a) return; document.title = `${a.nama} · Laci`; scrollTo(0, 0); setVal('terakhir', [id, ...getVal<string[]>('terakhir', []).filter(x => x !== id)].slice(0, 6)) }, [id]) // eslint-disable-line
  if (!a) return <main className="rumah"><h1>Alat tidak ada</h1><Btn jenis="utama" onClick={() => pergi('laci', true)}>Kembali ke laci</Btn></main>
  const S = a.layar, disemat = sematan.includes(id)
  return <div className={'alat ' + warnaKat(a.kat)}>
    <header><IkonBtn ikon={ArrowLeft} label="Kembali" onClick={kembali} /><h1>{a.nama}</h1>
      <IkonBtn ikon={p => <PushPin {...p} weight={disemat ? 'fill' : 'bold'} />} label={disemat ? 'Lepas sematan' : 'Sematkan'} aria-pressed={disemat} onClick={() => setSematan(s => disemat ? s.filter(x => x !== id) : [...s, id])} />
      <IkonBtn ikon={Info} label="Tentang alat ini" onClick={() => setInfo(true)} /></header>
    <main className="isi">{balik && <div className="catatan" style={{ alignItems: 'center', padding: '4px 4px 4px 14px' }}><span style={{ flex: 1 }}>Melanjutkan yang tadi.</span><Btn kecil onClick={baru}>Mulai baru</Btn></div>}<Pagar><Suspense fallback={<p className="redup">Membuka…</p>}><S /></Suspense></Pagar></main>
    <Lembar buka={info} tutup={() => setInfo(false)} judul={a.nama}><p>{a.singkat}.</p>
      <div className="rinci">{a.ganti && <div><span>Biasanya orang bayar</span><b>{a.ganti}</b></div>}{a.harga && <div><span>Harganya</span><span>{a.harga}</span></div>}<div><span>Diproses di</span><b>Perangkat ini</b></div></div>
      {a.jujur && <p className="redup">{a.jujur}</p>}</Lembar>
  </div>
}

export function App() {
  const r = useRute()
  useEffect(() => {
    if (!native) return
    let lepas = () => {}
    import('@capacitor/app').then(async ({ App: A }) => { const h = await A.addListener('backButton', () => { const d = document.querySelector<HTMLDialogElement>('dialog[open]'); if (d) d.dispatchEvent(new Event('cancel', { cancelable: true })); else if (['laci', ''].includes(location.hash.replace(/^#\/?/, ''))) A.exitApp(); else kembali() }); lepas = () => h.remove() })
    return () => lepas()
  }, [])
  useEffect(() => { if (!r.startsWith('alat/')) { document.title = 'Laci'; } }, [r])
  const tab = [['laci', 'Laci', Dresser], ['hari', 'Hari ini', CalendarDots], ['atur', 'Data & info', GearSix]] as const
  return <>
    {!utuh && <div className="gagal-baca" role="alert"><span>Catatanmu gagal dibaca dari penyimpanan. Isinya masih ada, tetapi apa pun yang kamu tulis sekarang tidak akan tersimpan.</span><Btn kecil onClick={() => location.reload()}>Buka ulang</Btn></div>}
    <Alatan id={r.startsWith('alat/') ? r.slice(5) : null} />
    {!r.startsWith('alat/') && <>
      {r === 'hari' ? <HariIni /> : r === 'atur' ? <Atur /> : <Rumah />}
      <nav className="tab" aria-label="Menu utama">{tab.map(([id, n, I]) => <button key={id} type="button" aria-current={(r === id || (id === 'laci' && !['hari', 'atur'].includes(r))) ? 'page' : undefined} onClick={() => pergi(id, true)}><I size={24} weight={r === id ? 'fill' : 'bold'} />{n}</button>)}</nav>
    </>}
    <Berjalan rute={r} /><Masuk />
    <DialogHost />
  </>
}
export const JUMLAH = ALAT.length
