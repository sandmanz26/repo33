import { useState } from 'react'
import { WhatsappLogo } from '@phosphor-icons/react'
import { Area, Btn, Kolom, Teks } from '../ui/kit'
import { useStored } from '../lib/store'
import { salin } from '../ui/dialog'
import { nomorWa } from '../lib/kecil'

export default function Wa() {
  const [n, setN] = useState(''), [p, setP] = useStored('wa-pesan', ''), [l, setL] = useStored<string[]>('wa-terakhir', []), no = nomorWa(n), tautan = `https://wa.me/${no}${p.trim() ? '?text=' + encodeURIComponent(p.trim()) : ''}`
  return <><div className="kotak"><Kolom label="Nomor"><Teks type="tel" autoFocus value={n} on={setN} placeholder="0812 3456 7890" style={{ fontSize: 22, fontWeight: 700 }} /></Kolom><Kolom label="Pesan (boleh kosong)"><Area rows={3} value={p} on={setP} placeholder="Halo, saya mau tanya" /></Kolom>
      {no ? <a className="btn utama" href={tautan} target="_blank" rel="noreferrer" onClick={() => setL(o => [no, ...o.filter(x => x !== no)].slice(0, 5))}><WhatsappLogo size={20} weight="bold" />Buka di WhatsApp</a> : <Btn jenis="utama" disabled>Buka di WhatsApp</Btn>}{no && <Btn onClick={() => salin(tautan, 'Tautan')}>Salin tautannya</Btn>}</div>
    {l.length > 0 && <div className="kotak"><div className="baris-ket"><h2>Terakhir dibuka</h2><Btn kecil jenis="polos" onClick={() => setL([])}>Bersihkan</Btn></div><ul className="daftar">{l.map(x => <li key={x}><button type="button" className="utama-b" onClick={() => { setN('+' + x); scrollTo(0, 0) }}><b>+{x}</b></button></li>)}</ul></div>}
    <p className="redup">Nomor luar negeri diawali tanda + dan kode negaranya. Nomor ini diberikan ke WhatsApp saat tombolnya diketuk.</p></>
}
