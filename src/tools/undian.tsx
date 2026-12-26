import { useEffect, useRef, useState } from 'react'
import { ArrowsClockwise, ShareNetwork } from '@phosphor-icons/react'
import { Area, Btn, Kolom, Langkah, Pilih, Saklar } from '../ui/kit'
import { kabar } from '../ui/dialog'
import { useStored } from '../lib/store'
import { acak, bagiTim } from '../lib/kecil'
import { bagikanTeks } from '../lib/files'
import { getar } from '../lib/notif'

export default function Undian() {
  const [teks, setTeks] = useStored('undian', ''), [cara, setCara] = useStored<'satu' | 'tim'>('undian-cara', 'satu'), [n, setN] = useStored('undian-tim', 2), [keluar, setKeluar] = useStored('undian-keluar', false), [jadi, setJadi] = useState<string | null>(null), [putar, setPutar] = useState(false), [tim, setTim] = useState<string[][]>([]), id = useRef(0)
  const l = teks.split(/[\n,;]+/).map(x => x.trim()).filter(Boolean); useEffect(() => () => clearTimeout(id.current), [])
  const undi = () => { const pemenang = l[acak(l.length)]; let i = 0; setPutar(true); const f = () => { if (++i < 16) { setJadi(l[acak(l.length)]); id.current = window.setTimeout(f, 45 + i * i * 1.1) } else { setJadi(pemenang); setPutar(false); getar(true); if (keluar) setTeks(o => { const b = o.split(/([\n,;]+)/), j = b.findIndex(x => x.trim() === pemenang); if (j >= 0) b.splice(j, 2); return b.join('') }) } }; f() }
  return <><Pilih berjudul label="Cara" value={cara} on={v => { setCara(v); setJadi(null); setTim([]) }} opsi={[['satu', 'Pilih satu'], ['tim', 'Bagi tim']]} />
    {cara === 'satu' && jadi !== null && <div className="kotak" aria-live="polite"><div className="jawab" style={{ '--uk': '48px', opacity: putar ? .55 : 1, padding: '22px 0' } as React.CSSProperties}><b data-testid="terpilih">{jadi}</b><span>{putar ? 'Mengundi' : 'Terpilih'}</span></div></div>}
    {cara === 'tim' && tim.map((t, i) => <div className="kotak" key={i} data-testid="tim"><h2>Tim {i + 1}</h2><p>{t.join(', ')}</p></div>)}
    {cara === 'satu' ? <Btn jenis="utama" penuh disabled={putar || l.length < (jadi && keluar ? 1 : 2)} onClick={undi}>{jadi ? 'Undi lagi' : 'Undi'}</Btn> : <div className="aksi"><Btn jenis="utama" ikon={tim.length ? ArrowsClockwise : undefined} disabled={l.length < n} onClick={() => { setTim(bagiTim(l, n)); getar(true) }}>{tim.length ? 'Kocok lagi' : 'Bagi'}</Btn>{tim.length > 0 && <Btn ikon={ShareNetwork} onClick={async () => { if ((await bagikanTeks(tim.map((t, i) => `Tim ${i + 1}: ${t.join(', ')}`).join('\n'))) === 'disalin') kabar('Hasilnya disalin') }}>Kirim</Btn>}</div>}
    <div className="kotak"><Kolom label={`Nama${l.length ? `, ${l.length} orang` : ''}`} hint="Satu nama per baris, atau dipisah koma."><Area rows={Math.min(10, Math.max(4, l.length + 1))} value={teks} on={setTeks} placeholder={'Ani\nBudi\nCitra'} /></Kolom>{cara === 'tim' ? <Kolom baris label="Jumlah tim"><Langkah label="Jumlah tim" value={n} on={setN} min={2} max={20} /></Kolom> : <Saklar label="Yang terpilih dikeluarkan" value={keluar} on={setKeluar} />}</div></>
}
