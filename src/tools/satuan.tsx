import { useState } from 'react'
import { ArrowsDownUp } from '@phosphor-icons/react'
import { Desimal, IkonBtn, Kolom, Pilih } from '../ui/kit'
import { useStored } from '../lib/store'
import { SATUAN, rapi, ubahSatuan } from '../lib/kecil'

const NYA: Record<string, [string, string]> = { panjang: ['inci', 'cm'], berat: ['ons', 'g'], luas: ['tumbak', 'm2'], isi: ['cup', 'ml'], laju: ['mph', 'kmj'], data: ['gb', 'mb'], suhu: ['f', 'c'] }
export default function Satuan() {
  const [j, setJ] = useStored('satuan', 'panjang'), [v, setV] = useState(1), [ab, setAb] = useStored<Record<string, [string, string]>>('satuan-pilih', {}), [a, b] = ab[j] ?? NYA[j], ganti = (x: string, y: string) => setAb(o => ({ ...o, [j]: [x, y] })), l = SATUAN[j].isi
  const Sel = ({ val, on, label }: { val: string; on: (x: string) => void; label: string }) => <select className="isian" aria-label={label} value={val} onChange={e => on(e.target.value)}>{l.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
  return <><Pilih label="Yang diubah" berjudul value={j} on={x => { setJ(x); if (v < 0) setV(-v) }} opsi={Object.entries(SATUAN).map(([k, s]) => [k, s.nama] as const)} />
    <div className="kotak"><div className="dua"><Kolom label="Angka"><Desimal ribuan key={j === 'suhu' ? 's' : 'l'} minus={j === 'suhu'} value={v} on={setV} /></Kolom><Sel label="Dari satuan" val={a} on={x => ganti(x, x === b ? a : b)} /></div><div style={{ display: 'flex', justifyContent: 'center' }}><IkonBtn ikon={ArrowsDownUp} label="Tukar satuan" onClick={() => ganti(b, a)} /></div><Sel label="Ke satuan" val={b} on={x => ganti(x === a ? b : a, x)} /><div className="jawab"><b data-testid="hasil-satuan">{rapi(ubahSatuan(j, v, a, b))}</b><span>{l.find(x => x[0] === b)![1]}</span></div></div>
    <div className="kotak"><h2>Dalam satuan lain</h2><div className="rinci">{l.filter(x => x[0] !== a && x[0] !== b).map(([k, n]) => <div key={k}><span>{n}</span><b>{rapi(ubahSatuan(j, v, a, k))}</b></div>)}</div></div>{j === 'luas' && <p className="redup">1 tumbak dihitung 14,0625 m², seperti yang umum di Jawa. Di beberapa daerah ukurannya lain.</p>}</>
}
