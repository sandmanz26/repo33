import { useState } from 'react'
import { Catatan, Kolom, Langkah, Pilih, Uang, Desimal } from '../ui/kit'
import { useStored } from '../lib/store'
import { rp } from '../lib/format'

export default function Zakat() {
  const [m, setM] = useState<'gaji' | 'maal' | 'fitrah'>('gaji'), [emas, setEmas] = useStored('zakat-emas', 0), [d, setD] = useStored('zakat', { gaji: 0, lain: 0, uang: 0, gr: 0, dagang: 0, utang: 0, jiwa: 4, beras: 15000 }), s = (g: Partial<typeof d>) => setD(o => ({ ...o, ...g })), nisab = 85 * emas
  const harta = Math.max(0, d.uang + d.gr * emas + d.dagang - d.utang), dasar = m === 'gaji' ? d.gaji + d.lain : harta, batas = m === 'gaji' ? nisab / 12 : nisab, wajib = emas > 0 && dasar >= batas, fitrah = d.jiwa * 2.5 * d.beras
  return <><Pilih berjudul label="Jenis zakat" value={m} on={setM} opsi={[['gaji', 'Penghasilan'], ['maal', 'Harta'], ['fitrah', 'Fitrah']]} />
    <div className="kotak"><div className="jawab">{m === 'fitrah' ? <><b data-testid="zakat">{rp(fitrah)}</b><span>atau {(d.jiwa * 2.5).toLocaleString('id-ID')} kg beras untuk {d.jiwa} jiwa</span></> : !emas || !dasar ? <span>Isi harga emas dan {m === 'gaji' ? 'penghasilanmu' : 'hartamu'}</span> : <><b data-testid="zakat">{wajib ? rp(dasar * .025) : 'Belum wajib'}</b><span>{wajib ? `2,5% dari ${rp(dasar)}` : `Batasnya ${rp(batas)}${m === 'gaji' ? ' sebulan' : ''}`}</span></>}</div></div>
    <div className="kotak">{m !== 'fitrah' && <Kolom label="Harga emas per gram" hint={emas ? `Batas wajib (nisab) 85 gram: ${rp(nisab)}` : 'Lihat harga emas hari ini, lalu isi di sini.'}><Uang value={emas} on={setEmas} /></Kolom>}
      {m === 'gaji' && <><Kolom label="Gaji sebulan"><Uang value={d.gaji} on={gaji => s({ gaji })} /></Kolom><Kolom label="Penghasilan lain sebulan"><Uang value={d.lain} on={lain => s({ lain })} /></Kolom></>}
      {m === 'maal' && <><Kolom label="Tabungan dan uang tunai"><Uang value={d.uang} on={uang => s({ uang })} /></Kolom><Kolom label="Emas yang disimpan"><Desimal value={d.gr} on={gr => s({ gr })} akhiran="gram" /></Kolom><Kolom label="Barang dagangan"><Uang value={d.dagang} on={dagang => s({ dagang })} /></Kolom><Kolom label="Utang yang harus dibayar"><Uang value={d.utang} on={utang => s({ utang })} /></Kolom></>}
      {m === 'fitrah' && <><Kolom baris label="Jumlah jiwa"><Langkah label="Jumlah jiwa" value={d.jiwa} on={jiwa => s({ jiwa })} min={1} max={50} /></Kolom><Kolom label="Harga beras per kg"><Uang value={d.beras} on={beras => s({ beras })} /></Kolom></>}</div>
    <Catatan>{m === 'fitrah' ? 'Tiap jiwa 2,5 kg makanan pokok. Nilai uangnya di daerahmu ditetapkan Baznas setempat.' : m === 'maal' ? 'Zakat harta berlaku kalau hartanya sudah dimiliki satu tahun Hijriah.' : 'Batas bulanan di sini 85 gram emas dibagi 12. Baznas menetapkan angkanya tiap tahun dan bisa berbeda.'}</Catatan></>
}
