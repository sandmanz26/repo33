import { useEffect } from 'react'
import { ArrowsLeftRight } from '@phosphor-icons/react'
import { Btn } from '../ui/kit'
import { terhapus } from '../ui/dialog'
import { useStored } from '../lib/store'
import { getar, layarMenyala } from '../lib/notif'

const AWAL = { a: { nama: 'Tim A', n: 0, set: 0 }, b: { nama: 'Tim B', n: 0, set: 0 } }, W = { a: '#c2243a', b: '#1d4fb0' }
export default function Skor() {
  const [s, setS] = useStored('skor', AWAL); useEffect(() => { layarMenyala(true, 'skor'); return () => { layarMenyala(false, 'skor') } }, [])
  const Tim = (k: 'a' | 'b') => <div key={k} style={{ '--tim': W[k] } as React.CSSProperties}><input className="isian" aria-label={k === 'a' ? 'Nama tim kiri' : 'Nama tim kanan'} maxLength={18} value={s[k].nama} onChange={e => setS(o => ({ ...o, [k]: { ...o[k], nama: e.target.value } }))} /><button type="button" className="ketuk-besar" aria-label={`Tambah skor ${s[k].nama}`} onClick={() => { getar(); setS(o => ({ ...o, [k]: { ...o[k], n: o[k].n + 1 } })) }}><b data-testid={'skor-' + k}>{s[k].n}</b><span>{s[k].set > 0 && `Menang ${s[k].set} set`}</span></button><Btn disabled={!s[k].n} aria-label={`Kurangi skor ${s[k].nama}`} onClick={() => setS(o => ({ ...o, [k]: { ...o[k], n: Math.max(0, o[k].n - 1) } }))}>Kurangi</Btn></div>
  const ganti = (f: typeof AWAL, kata: string) => { const l = s; setS(f); terhapus(kata, () => setS(l)) }, m = s.a.n === s.b.n ? null : s.a.n > s.b.n ? 'a' : 'b'
  return <><div className="papan-skor">{Tim('a')}{Tim('b')}</div><div className="aksi"><Btn disabled={!m} onClick={() => ganti({ a: { ...s.a, n: 0, set: s.a.set + (m === 'a' ? 1 : 0) }, b: { ...s.b, n: 0, set: s.b.set + (m === 'b' ? 1 : 0) } }, `Set untuk ${s[m!].nama}`)}>Set selesai</Btn><Btn ikon={ArrowsLeftRight} onClick={() => setS(o => ({ a: o.b, b: o.a }))}>Tukar sisi</Btn><Btn onClick={() => ganti({ a: { ...s.a, n: 0, set: 0 }, b: { ...s.b, n: 0, set: 0 } }, 'Skor dimulai dari nol')}>Mulai dari nol</Btn></div></>
}
