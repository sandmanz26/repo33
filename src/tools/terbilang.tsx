import { useState } from 'react'
import { Btn, Kolom, Pilih, Uang } from '../ui/kit'
import { salin } from '../ui/dialog'
import { terbilang } from '../lib/format'
import { UBAH_TEKS } from '../lib/kecil'

export default function Terbilang() {
  const [n, setN] = useState(0), [g, setG] = useState<'kalimat' | 'judul' | 'besar'>('kalimat'), t = UBAH_TEKS[g][1](terbilang(n) + ' rupiah')
  return <div className="kotak"><Kolom label="Angka"><Uang autoFocus value={n} on={setN} style={{ fontSize: 22, fontWeight: 700 }} /></Kolom><Pilih berjudul label="Gaya huruf" value={g} on={setG} opsi={[['kalimat', 'Biasa'], ['judul', 'Tiap Kata'], ['besar', 'KAPITAL']]} />{n > 0 && <><div className="jawab" style={{ '--uk': '24px' } as React.CSSProperties}><b data-testid="terbilang" style={{ letterSpacing: '-.01em', lineHeight: 1.3 }}>{t}</b></div><Btn jenis="utama" onClick={() => salin(t)}>Salin</Btn></>}</div>
}
