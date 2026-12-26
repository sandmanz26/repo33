import { useState } from 'react'
import { Desimal, Kolom, Langkah, Pilih } from '../ui/kit'
import { useStored } from '../lib/store'
import { butuhKeramik, kalengCat } from '../lib/kecil'
import { num } from '../lib/format'

export default function CatKeramik() {
  const [m, setM] = useState<'cat' | 'keramik'>('cat'), [r, setR] = useStored('ruang', { p: 0, l: 0, t: 3, bukaan: 3, lapis: 2, sebar: 10, k: '40x40', dus: 6, cadang: 10 }), s = (g: Partial<typeof r>) => setR(o => ({ ...o, ...g })), [kp, kl] = r.k.split('x').map(Number), c = kalengCat(r), k = butuhKeramik({ ...r, kp, kl })
  return <><Pilih berjudul label="Hitung" value={m} on={setM} opsi={[['cat', 'Cat dinding'], ['keramik', 'Keramik lantai']]} />
    <div className="kotak"><div className="jawab">{!r.p || !r.l ? <span>Isi ukuran ruangannya</span> : m === 'cat' ? <><b data-testid="cat">{num(c.liter, 1)} liter</b><span>untuk dinding {num(c.luas, 1)} m²</span></> : <><b data-testid="keramik">{k.dus} dus</b><span>{num(k.buah)} keping untuk {num(k.luas, 1)} m²</span></>}</div></div>
    <div className="kotak"><div className="dua"><Kolom label="Panjang"><Desimal value={r.p || undefined} on={p => s({ p })} akhiran="m" /></Kolom><Kolom label="Lebar"><Desimal value={r.l || undefined} on={l => s({ l })} akhiran="m" /></Kolom>{m === 'cat' && <><Kolom label="Tinggi dinding"><Desimal value={r.t} on={t => s({ t })} akhiran="m" /></Kolom><Kolom label="Pintu, jendela"><Desimal value={r.bukaan} on={bukaan => s({ bukaan })} akhiran="m²" /></Kolom></>}</div>
      {m === 'cat' ? <><Kolom baris label="Berapa lapis"><Langkah label="Lapis" value={r.lapis} on={lapis => s({ lapis })} min={1} max={5} /></Kolom><Kolom baris label="Seliter untuk" hint="Tertulis di kaleng cat"><Langkah label="Daya sebar" value={r.sebar} on={sebar => s({ sebar })} min={4} max={16} akhiran=" m²" /></Kolom></>
        : <><Kolom label="Ukuran keramik"><select className="isian" value={r.k} onChange={e => s({ k: e.target.value, dus: ({ '20x20': 25, '25x40': 10, '30x30': 11, '40x40': 6, '50x50': 4, '60x60': 4, '60x120': 2 } as Record<string, number>)[e.target.value] })}>{['20x20', '25x40', '30x30', '40x40', '50x50', '60x60', '60x120'].map(x => <option key={x} value={x}>{x.replace('x', ' × ')} cm</option>)}</select></Kolom><Kolom baris label="Isi satu dus"><Langkah label="Isi dus" value={r.dus} on={dus => s({ dus })} min={1} max={50} akhiran=" keping" /></Kolom><Pilih label="Cadangan untuk potongan" value={r.cadang} on={cadang => s({ cadang })} opsi={[[5, '5%'], [10, '10%'], [15, '15%']]} /></>}</div></>
}
