import { Desimal, Kolom, Langkah, Saklar, Uang } from '../ui/kit'
import { useStored } from '../lib/store'
import { ongkosBensin } from '../lib/kecil'
import { num, rp } from '../lib/format'

export default function OngkosBensin() {
  const [o, setO] = useStored('ongkos-bensin', { km: 0, irit: 12, harga: 10000, pp: true, lain: 0, orang: 1 }), h = ongkosBensin(o), s = (g: Partial<typeof o>) => setO(x => ({ ...x, ...g }))
  return <><div className="kotak"><div className="jawab"><span>{o.orang > 1 ? 'Tiap orang' : 'Ongkosnya'}</span><b data-testid="ongkos">{rp(h.tiap)}</b><span>{num(h.km)} km, {num(h.liter, 1)} liter{o.orang > 1 && `, total ${rp(h.total)}`}</span></div></div>
    <div className="kotak"><Kolom label="Jarak sekali jalan"><Desimal ribuan value={o.km || undefined} on={km => s({ km })} akhiran="km" /></Kolom><Saklar label="Pulang pergi" value={o.pp} on={pp => s({ pp })} /><div className="dua"><Kolom label="Seliter untuk"><Desimal value={o.irit} on={irit => s({ irit })} akhiran="km" /></Kolom><Kolom label="Harga per liter"><Uang value={o.harga} on={harga => s({ harga })} /></Kolom></div><Kolom label="Tol dan parkir"><Uang value={o.lain} on={lain => s({ lain })} /></Kolom><Kolom baris label="Dibagi orang"><Langkah label="Jumlah orang" value={o.orang} on={orang => s({ orang })} min={1} max={60} /></Kolom></div><p className="redup">Motor biasanya 40 sampai 60 km per liter, mobil kota 10 sampai 15 km.</p></>
}
