import { Desimal, Kolom } from '../ui/kit'
import { useStored } from '../lib/store'
import { bmi } from '../lib/kecil'
import { num } from '../lib/format'

export default function BeratIdeal() {
  const [d, setD] = useStored('berat-ideal', { kg: 0, cm: 0 }), h = d.kg > 9 && d.cm > 99 ? bmi(d.kg, d.cm) : null, x = h ? Math.max(0, Math.min(100, ((h.v - 14) / 20) * 100)) : 0, beda = h ? (d.kg < h.dari ? h.dari - d.kg : d.kg > h.ke ? d.kg - h.ke : 0) : 0
  return <><div className="kotak"><div className="dua"><Kolom label="Berat"><Desimal value={d.kg || undefined} on={kg => setD({ ...d, kg })} akhiran="kg" /></Kolom><Kolom label="Tinggi"><Desimal value={d.cm || undefined} on={cm => setD({ ...d, cm })} akhiran="cm" /></Kolom></div></div>
    {h && <div className="kotak"><div className="jawab" data-testid="bmi"><b>{h.kat}</b><span>Indeks massa tubuh {num(h.v, 1)}</span></div><div style={{ position: 'relative', height: 14, borderRadius: 7, background: 'linear-gradient(90deg, var(--garis) 0 22.5%, var(--baik) 22.5% 55%, var(--kuning) 55% 65%, var(--bahaya) 65%)' }}><i style={{ position: 'absolute', left: `${x}%`, top: -5, width: 6, height: 24, marginLeft: -3, borderRadius: 3, background: 'var(--tinta)', boxShadow: '0 0 0 2px var(--muka)' }} /></div><div className="rinci"><div><span>Berat normal untuk tinggimu</span><b>{num(h.dari)}–{num(h.ke)} kg</b></div>{beda > 0 && <div><span>Selisihnya</span><b>{num(beda, 1)} kg</b></div>}</div></div>}
    <p className="redup">Memakai batas Kementerian Kesehatan untuk orang dewasa. Tidak berlaku untuk anak, ibu hamil, dan orang yang sangat berotot.</p></>
}
