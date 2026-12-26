import { Drop, Minus } from '@phosphor-icons/react'
import { Btn, Kolom, Langkah } from '../ui/kit'
import { useStored } from '../lib/store'
import { useHari } from '../lib/hari'
import { getar } from '../lib/notif'
import { dari, geser, num } from '../lib/format'

export default function MinumAir() {
  const h = useHari(), [l, setL] = useStored<Record<string, number>>('minum', {}), [o, setO] = useStored('minum-atur', { ml: 250, target: 8 }), n = l[h] ?? 0, set = (v: number) => { getar(v === o.target); setL(x => ({ ...x, [h]: Math.max(0, v) })) }
  return <><button type="button" className="ketuk-besar" aria-label="Minum satu gelas" onClick={() => set(n + 1)} style={{ background: `linear-gradient(0deg, var(--air) ${Math.min(100, (n / o.target) * 100)}%, var(--muka) 0)`, color: 'var(--tinta)' }}><b data-testid="gelas">{n}</b><span style={{ fontWeight: 650 }}>dari {o.target} gelas, {num((n * o.ml) / 1000, 2)} liter</span>{!n && <span>Ketuk tiap habis segelas</span>}</button>
    <Btn ikon={Minus} penuh disabled={!n} onClick={() => set(n - 1)}>Kurangi satu</Btn>
    <div className="kotak"><h2>Tujuh hari terakhir</h2><div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, textAlign: 'center' }}>{[6, 5, 4, 3, 2, 1, 0].map(i => { const d = geser(h, -i), v = l[d] ?? 0; return <div key={d}><Drop size={26} weight={v >= o.target ? 'fill' : 'regular'} color={v >= o.target ? 'var(--biru)' : 'var(--tinta2)'} style={{ margin: '0 auto' }} /><b style={{ display: 'block' }}>{v}</b><small className="redup">{dari(d).toLocaleDateString('id-ID', { weekday: 'short' })}</small></div> })}</div></div>
    <div className="kotak"><Kolom baris label="Target sehari"><Langkah label="Target gelas" value={o.target} on={target => setO({ ...o, target })} min={1} max={20} /></Kolom><Kolom baris label="Isi gelas"><Langkah label="Isi gelas" value={o.ml} on={ml => setO({ ...o, ml })} min={100} max={1000} step={50} akhiran=" ml" /></Kolom></div></>
}
