import { useState } from 'react'
import { ArrowsClockwise, Copy } from '@phosphor-icons/react'
import { Btn, Geser, Saklar } from '../ui/kit'
import { useStored } from '../lib/store'
import { bitSandi, buatSandi } from '../lib/kecil'
import { salinRahasia } from './brankas'

export default function SandiAcak() {
  const [o, setO] = useStored('sandi-acak', { n: 16, besar: true, angka: true, simbol: true }), [s, setS] = useState(() => buatSandi(o)), bit = bitSandi(o), ubah = (g: Partial<typeof o>) => { const x = { ...o, ...g }; setO(x); setS(buatSandi(x)) }
  return <><div className="kotak"><div className="jawab" style={{ '--uk': '26px', padding: '14px 0' } as React.CSSProperties}><b data-testid="sandi" style={{ fontFamily: 'ui-monospace, monospace', letterSpacing: 0, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{s}</b><span>{bit < 50 ? 'Lemah, mudah ditebak komputer' : bit < 75 ? 'Cukup untuk akun biasa' : 'Kuat'}</span></div><div className="aksi"><Btn ikon={ArrowsClockwise} onClick={() => setS(buatSandi(o))}>Ganti</Btn><Btn jenis="utama" ikon={Copy} onClick={() => salinRahasia(s, 'Kata sandi')}>Salin</Btn></div></div>
    <div className="kotak"><Geser label="Panjang" value={o.n} on={n => ubah({ n })} min={8} max={40} tampil={`${o.n} huruf`} /><Saklar label="Huruf besar" value={o.besar} on={besar => ubah({ besar })} /><Saklar label="Angka" value={o.angka} on={angka => ubah({ angka })} /><Saklar label="Simbol" value={o.simbol} on={simbol => ubah({ simbol })} /></div><p className="redup">Huruf yang mirip seperti l, I, 1, O, dan 0 tidak dipakai. Kata sandi ini tidak disimpan; simpan di Brankas sandi atau tulis di tempat aman.</p></>
}
