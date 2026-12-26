import { useState } from 'react'
import { Angka2, Desimal, Kolom, Pilih, Uang } from '../ui/kit'
import { potong, rapi } from '../lib/kecil'
import { num, rp } from '../lib/format'

export default function Diskon() {
  const [m, setM] = useState<'diskon' | 'dari' | 'berapa' | 'naik'>('diskon'), [h, setH] = useState(0), [d, setD] = useState([0, 0]), [a, setA] = useState(0), [b, setB] = useState(0), bayar = potong(h, d)
  const jwb = m === 'dari' ? rapi((a / 100) * b) : m === 'berapa' ? (b ? rapi((a / b) * 100) + '%' : '–') : a ? (b >= a ? 'Naik ' : 'Turun ') + rapi(Math.abs(((b - a) / a) * 100)) + '%' : '–'
  return <><Pilih berjudul label="Hitung" value={m} on={setM} opsi={[['diskon', 'Diskon'], ['dari', '% dari'], ['berapa', 'Berapa %'], ['naik', 'Selisih']]} />
    {m === 'diskon' ? <><div className="kotak"><div className="jawab"><span>Jadi bayar</span><b data-testid="bayar">{rp(bayar)}</b>{bayar < h && <span>Hemat {rp(h - bayar)}, atau {num((1 - bayar / h) * 100, 1)}%</span>}</div></div><div className="kotak"><Kolom label="Harga asli"><Uang autoFocus value={h} on={setH} /></Kolom><div className="dua"><Kolom label="Diskon"><Desimal value={d[0]} on={v => setD([v, d[1]])} akhiran="%" /></Kolom><Kolom label="Diskon tambahan"><Desimal value={d[1]} on={v => setD([d[0], v])} akhiran="%" /></Kolom></div><div className="aksi">{[10, 20, 30, 50, 70].map(x => <button type="button" className="btn kecil" style={{ flex: '1 1 15%' }} key={x} onClick={() => setD([x, d[1]])}>{x}%</button>)}</div>{d[1] > 0 && <p className="redup">Diskon {num(d[0], 1)}% + {num(d[1], 1)}% bukan {num(d[0] + d[1], 1)}%. Yang kedua memotong harga yang sudah didiskon.</p>}</div></>
      : <div className="kotak"><div className="jawab"><b data-testid="persen">{jwb}</b></div><div className="dua"><Kolom label={m === 'dari' ? 'Persen' : m === 'berapa' ? 'Angka' : 'Semula'}><Desimal ribuan value={a} on={setA} akhiran={m === 'dari' ? '%' : undefined} /></Kolom><Kolom label={m === 'dari' ? 'Dari' : m === 'berapa' ? 'Dari total' : 'Menjadi'}><Desimal ribuan value={b} on={setB} /></Kolom></div></div>}{m === 'naik' && a > 0 && <div className="kotak"><Angka2 data={[['Selisihnya', rapi(Math.abs(b - a))]]} /></div>}</>
}
