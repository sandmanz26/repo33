import { useState } from 'react'
import { ArrowSquareOut, Copy } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, useKerja } from '../ui/kit'
import { Pemindai } from '../ui/pemindai'
import { bacaKode, tafsir } from '../lib/qr'
import { keBlob, muatGambar } from '../lib/image'
import { useStored } from '../lib/store'
import { getar } from '../lib/notif'
import { jam, tgl, ymd } from '../lib/format'
import { kabar } from '../ui/dialog'

export default function PindaiQr() {
  const [t, setT] = useState<string | null>(null), [cam, setCam] = useState(false), [rw, setRw] = useStored<{ t: string; w: number }[]>('qr-riwayat', []), k = useKerja()
  const dapat = (x: string) => { getar(); setT(x); setCam(false); if (!/^otpauth|^WIFI:/i.test(x)) setRw(o => [{ t: x, w: Date.now() }, ...o.filter(r => r.t !== x)].slice(0, 50)) }
  const s = t !== null ? tafsir(t) : null
  return <>{cam && <Pemindai on={dapat} />}
    {s && <div className="kotak" data-testid="hasil-qr"><h2 style={{ fontSize: 24, overflowWrap: 'anywhere' }}>{s.judul}</h2><div style={{ display: 'grid', gap: 10 }}>{s.rinci.map(([a, b]) => <div key={a}><span className="redup kecil-teks">{a}</span><div style={{ overflowWrap: 'anywhere' }}>{b}</div></div>)}</div>{s.awas.map(a => <Catatan awas key={a}>{a}</Catatan>)}
      <div className="aksi">{s.url && <a className="btn utama" href={s.url} target="_blank" rel="noreferrer noopener"><ArrowSquareOut size={20} weight="bold" />Buka situs</a>}{s.salin && <Btn ikon={Copy} onClick={() => navigator.clipboard.writeText(s.salin).then(() => kabar('Disalin'), () => kabar('Tidak bisa menyalin.', true))}>{s.jenis === 'wifi' ? 'Salin kata sandi' : 'Salin'}</Btn>}</div></div>}
    {!cam && <Btn jenis={s ? '' : 'utama'} penuh onClick={() => { setT(null); setCam(true) }}>{s ? 'Pindai lagi' : 'Pindai dengan kamera'}</Btn>}
    {!s && (k.bar ?? <AmbilBerkas terima={['gambar']} label="Ambil dari foto atau tangkapan layar" on={([f]) => k.jalan('Mencari kode', async () => { const r = await bacaKode(await keBlob(await muatGambar(f, 2200), 'image/png')); if (!r) throw new Error('Tidak ada kode yang terbaca di foto ini. Coba foto yang lebih dekat.'); dapat(r.text) })} />)}
    {rw.length > 0 && <div className="kotak"><h2>Riwayat</h2><ul className="daftar">{rw.slice(0, 15).map(r => <li key={r.w}><button type="button" className="utama-b" onClick={() => { setT(r.t); scrollTo(0, 0) }}><b>{tafsir(r.t).judul}</b><small>{tgl(ymd(new Date(r.w)), { day: 'numeric', month: 'short' })} {jam(r.w)}</small></button></li>)}</ul><Btn onClick={() => setRw([])}>Hapus riwayat</Btn></div>}</>
}
