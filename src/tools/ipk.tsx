import { Plus, X } from '@phosphor-icons/react'
import { Btn, Desimal, IkonBtn, Kolom, Langkah } from '../ui/kit'
import { useStored } from '../lib/store'
import { ipk } from '../lib/kecil'
import { num } from '../lib/format'
import { uid } from '../lib/store'

const N: [string, number][] = [['A', 4], ['A-', 3.7], ['B+', 3.3], ['B', 3], ['B-', 2.7], ['C+', 2.3], ['C', 2], ['D', 1], ['E', 0]]
export default function Ipk() {
  const [l, setL] = useStored<{ id: string; mk: string; sks: number; n: number }[]>('ipk', [{ id: 'a', mk: '', sks: 3, n: 4 }]), [lalu, setLalu] = useStored('ipk-lalu', { sks: 0, v: 0 }), s = ipk(l), t = ipk([...l, ...(lalu.sks ? [{ sks: lalu.sks, n: lalu.v }] : [])]), ubah = (id: string, g: object) => setL(o => o.map(x => (x.id === id ? { ...x, ...g } : x)))
  return <><div className="kotak"><div className="jawab"><span>{lalu.sks ? 'IPK' : 'IP semester ini'}</span><b data-testid="ipk">{num(t.v, 2)}</b><span>{t.sks} SKS{lalu.sks > 0 && `, semester ini ${num(s.v, 2)}`}</span></div></div>
    <div className="kotak">{l.map((x, i) => <div key={x.id} style={{ display: 'grid', gap: 8, borderBottom: i < l.length - 1 ? '1px solid var(--garis)' : 0, paddingBottom: i < l.length - 1 ? 14 : 0 }}><div style={{ display: 'flex', gap: 6 }}><input className="isian" aria-label={`Mata kuliah ${i + 1}`} placeholder={`Mata kuliah ${i + 1}`} value={x.mk} onChange={e => ubah(x.id, { mk: e.target.value })} /><IkonBtn ikon={X} label={`Hapus mata kuliah ${i + 1}`} disabled={l.length < 2} onClick={() => setL(o => o.filter(y => y.id !== x.id))} /></div><div className="dua"><Langkah label={`SKS ${i + 1}`} value={x.sks} on={sks => ubah(x.id, { sks })} min={1} max={12} akhiran=" SKS" /><select className="isian" aria-label={`Nilai ${i + 1}`} value={x.n} onChange={e => ubah(x.id, { n: Number(e.target.value) })}>{N.map(([a, b]) => <option key={a} value={b}>{a} ({num(b, 1)})</option>)}</select></div></div>)}<Btn ikon={Plus} onClick={() => setL(o => [...o, { id: uid(), mk: '', sks: 3, n: 4 }])}>Mata kuliah</Btn></div>
    <div className="kotak"><h2>Semester sebelumnya</h2><div className="dua"><Kolom label="IPK"><Desimal value={lalu.v || undefined} on={v => setLalu({ ...lalu, v: Math.min(4, v) })} /></Kolom><Kolom label="Jumlah SKS"><Desimal value={lalu.sks || undefined} on={sks => setLalu({ ...lalu, sks })} /></Kolom></div></div><p className="redup">Bobot A- dan B+ bisa berbeda di tiap kampus.</p></>
}
