import { useState } from 'react'
import { Plus, X } from '@phosphor-icons/react'
import { Btn, Catatan, Desimal, IkonBtn, Kolom } from '../ui/kit'
import { useStored } from '../lib/store'
import { TARIF, kwhBulan } from '../lib/kecil'
import { num, rp } from '../lib/format'
import { uid } from '../lib/store'

const CONTOH: [string, number, number][] = [['AC ½ PK', 400, 8], ['AC 1 PK', 800, 8], ['Kulkas', 60, 24], ['Kipas angin', 45, 10], ['Penanak nasi', 350, 1], ['TV', 60, 5], ['Pompa air', 250, 2], ['Mesin cuci', 300, 1], ['Setrika', 350, .5], ['Dispenser', 350, 4], ['Laptop', 60, 6], ['Lampu LED', 10, 10]]
export default function Listrik() {
  const [l, setL] = useStored<{ id: string; nama: string; w: number; j: number }[]>('listrik', []), [t, setT] = useStored('listrik-tarif', 1444.7), [lain, setLain] = useState(false), [sendiri, setSendiri] = useState(false), resmi = !sendiri && TARIF.some(x => x[0] === t), kwh = l.reduce((a, x) => a + kwhBulan(x.w, x.j), 0), ubah = (id: string, g: object) => setL(o => o.map(x => (x.id === id ? { ...x, ...g } : x))), tambah = (nama: string, w: number, j: number) => { setL(o => [...o, { id: uid(), nama, w, j }]); setLain(false) }
  return <>{l.length > 0 && <div className="kotak"><div className="jawab"><span>Perkiraan sebulan</span><b data-testid="biaya">{rp(kwh * t)}</b><span>{num(kwh, 1)} kWh</span></div></div>}
    {l.map(x => <div className="kotak" key={x.id}><div className="baris-ket"><h2>{x.nama}</h2><span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><b>{rp(kwhBulan(x.w, x.j) * t)}</b><IkonBtn ikon={X} label={`Hapus ${x.nama}`} onClick={() => setL(o => o.filter(y => y.id !== x.id))} /></span></div><div className="dua"><Kolom label="Daya"><Desimal ribuan value={x.w} on={w => ubah(x.id, { w })} akhiran="watt" /></Kolom><Kolom label="Dipakai sehari"><Desimal value={x.j} on={j => ubah(x.id, { j: Math.min(24, j) })} akhiran="jam" /></Kolom></div></div>)}
    {!l.length || lain ? <div className="kotak"><h2>{l.length ? 'Alat lain' : 'Alat apa saja di rumah?'}</h2><div className="aksi">{CONTOH.map(([n, w, j]) => <Btn key={n} style={{ flex: '1 1 40%' }} onClick={() => tambah(n, w, j)}>{n}</Btn>)}<Btn style={{ flex: '1 1 40%' }} onClick={() => tambah('Alat lain', 100, 1)}>Lainnya</Btn></div></div> : <Btn ikon={Plus} onClick={() => setLain(true)}>Tambah alat</Btn>}
    <div className="kotak"><Kolom label="Daya listrik rumah"><select className="isian" value={resmi ? t : 0} onChange={e => { const v = Number(e.target.value); setSendiri(!v); if (v) setT(v) }}>{TARIF.map(([v, n]) => <option key={v} value={v}>{n}</option>)}<option value={0}>Isi tarif sendiri</option></select></Kolom>{resmi ? <p className="redup">Rp{num(t, 2)} per kWh</p> : <Kolom label="Tarif per kWh"><Desimal ribuan value={t} on={setT} akhiran="rupiah" /></Kolom>}</div><Catatan>Tarif PLN Oktober sampai Desember 2026, belum termasuk pajak penerangan jalan. Kalau tarifnya sudah berubah, isi sendiri. Daya di contoh hanya perkiraan; angka pastinya ada di label alat.</Catatan></>
}
