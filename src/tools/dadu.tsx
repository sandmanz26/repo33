import { useState } from 'react'
import { Btn, Desimal, Kolom, Langkah, Pilih } from '../ui/kit'
import { useStored } from '../lib/store'
import { acak } from '../lib/kecil'
import { getar } from '../lib/notif'
import { num } from '../lib/format'

const TITIK = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]
const Dadu = ({ n }: { n: number }) => <div className="dadu" role="img" aria-label={`Dadu ${n}`}>{Array.from({ length: 9 }, (_, i) => (TITIK[n].includes(i) ? <i key={i} /> : <span key={i} />))}</div>
export default function DaduKoin() {
  const [j, setJ] = useStored<'dadu' | 'koin' | 'angka'>('dadu', 'dadu'), [n, setN] = useStored('dadu-n', 2), [r, setR] = useStored('dadu-rentang', { a: 1, z: 100 }), [h, setH] = useState<{ k: number; v: number[] } | null>(null), a = Math.min(r.a, r.z), z = Math.max(r.a, r.z)
  const jalan = () => { getar(true); setH(o => ({ k: (o?.k ?? 0) + 1, v: j === 'dadu' ? Array.from({ length: n }, () => acak(6) + 1) : j === 'koin' ? [acak(2)] : [a + acak(z - a + 1)] })) }, v = h?.v ?? (j === 'dadu' ? Array(n).fill(1) : [0])
  return <><Pilih berjudul label="Jenis" value={j} on={x => { setJ(x); setH(null) }} opsi={[['dadu', 'Dadu'], ['koin', 'Koin'], ['angka', 'Angka']]} />
    <button type="button" className="kotak" aria-label={j === 'dadu' ? 'Lempar dadu' : j === 'koin' ? 'Lempar koin' : 'Ambil angka'} onClick={jalan} style={{ minHeight: 270, placeContent: 'center', justifyItems: 'center', width: '100%' }}>
      <div key={h?.k} className={h ? 'gulir-acak' : ''} style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center', opacity: h ? 1 : .4 }}>{j === 'dadu' ? v.map((x, i) => <Dadu key={i} n={x} />) : j === 'koin' ? <div className="koin">{v[0] ? 'Gambar' : 'Angka'}</div> : <div className="nilai-besar">{h ? num(v[0]) : '?'}</div>}</div>
      <p className={h ? '' : 'redup'} data-testid="jumlah" aria-live="polite">{!h ? 'Ketuk di sini' : j === 'dadu' && n > 1 ? <>Jumlah <b>{v.reduce((x, y) => x + y, 0)}</b></> : 'Ketuk untuk mengulang'}</p></button>
    {j === 'dadu' && <div className="kotak"><Kolom baris label="Jumlah dadu"><Langkah label="Jumlah dadu" value={n} on={x => { setN(x); setH(null) }} min={1} max={6} /></Kolom></div>}
    {j === 'angka' && <div className="kotak"><div className="dua"><Kolom label="Dari"><Desimal ribuan value={r.a} on={x => setR({ ...r, a: Math.round(x) })} /></Kolom><Kolom label="Sampai"><Desimal ribuan value={r.z} on={x => setR({ ...r, z: Math.round(x) })} /></Kolom></div></div>}
    <Btn jenis="utama" penuh onClick={jalan}>{j === 'angka' ? 'Ambil angka' : 'Lempar'}</Btn></>
}
