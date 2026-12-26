import { Copy } from '@phosphor-icons/react'
import { Angka2, Area, Btn } from '../ui/kit'
import { salin, terhapus } from '../ui/dialog'
import { useStored } from '../lib/store'
import { UBAH_TEKS, hitungTeks } from '../lib/kecil'
import { num } from '../lib/format'

export default function RapikanTeks() {
  const [t, setT] = useStored('rapikan-teks', ''), h = hitungTeks(t), m = Math.ceil(h.menit), ubah = (b: string, kata: string) => { const l = t; if (b === l) return; setT(b); terhapus(kata, () => setT(l)) }
  return <><Area rows={9} aria-label="Teks" value={t} on={setT} placeholder="Tempel atau ketik tulisan di sini" style={{ background: 'var(--muka)' }} />
    <div className="kotak" data-testid="hitung-teks"><Angka2 data={[['Kata', num(h.kata)], ['Huruf', num(h.huruf)], ['Tanpa spasi', num(h.tanpaSpasi)], ['Waktu baca', t.trim() ? `±${m} menit` : '–']]} /></div>
    <div className="aksi">{Object.entries(UBAH_TEKS).map(([k, [n, f]]) => <Btn key={k} kecil disabled={!t} style={{ flex: '1 1 40%' }} onClick={() => ubah(f(t), n)}>{n}</Btn>)}</div>
    <div className="aksi"><Btn disabled={!t} onClick={() => ubah('', 'Teks dikosongkan')}>Kosongkan</Btn><Btn jenis="utama" ikon={Copy} disabled={!t} onClick={() => salin(t)}>Salin</Btn></div></>
}
