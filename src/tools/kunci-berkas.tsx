import { useState } from 'react'
import { AmbilBerkas, Btn, Catatan, Hasil, Kolom, Saklar, Teks, useKerja } from '../ui/kit'
import { bergembok, bukaGembok, gembok } from '../lib/gembok'
import type { Berkas } from '../lib/files'
import { bytes } from '../lib/format'
import { kabar } from '../ui/dialog'

const MIME: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg', m4a: 'audio/mp4', txt: 'text/plain' }
export default function KunciBerkas() {
  const [fs, setFs] = useState<File[]>([]), [buka, setBuka] = useState(false), [a, setA] = useState(''), [b, setB] = useState(''), [lihat, setLihat] = useState(false), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), tot = fs.reduce((s, f) => s + f.size, 0)
  const pilih = async (l: File[]) => { const t = await Promise.all(l.map(bergembok)); if (t.some(Boolean) && !t.every(Boolean)) return kabar('Pilih berkas .kunci saja, atau berkas biasa saja. Jangan dicampur.', true); if (l.some(f => f.size > 400 * 1048576)) return kabar('Maksimal 400 MB per berkas.', true); setBuka(t[0]); setFs(l); setJadi([]); setA(''); setB('') }
  if (!fs.length) return <><AmbilBerkas terima={['lain']} banyak on={pilih} label="Pilih berkas" /><Catatan>Pilih berkas biasa untuk digembok, atau berkas .kunci untuk dibuka lagi.</Catatan></>
  const jalan = () => k.jalan(buka ? 'Membuka berkas' : 'Menggembok berkas', async maju => { const o: Berkas[] = []; for (const [i, f] of fs.entries()) { if (buka) { const r = await bukaGembok(f, a); o.push({ name: r.name, blob: new Blob([r.data as BlobPart], { type: MIME[r.name.split('.').pop()!.toLowerCase()] ?? '' }) }) } else o.push({ name: f.name + '.kunci', blob: await gembok(f, a) }); maju((i + 1) / fs.length) } setJadi(o) })
  return <><form className="kotak" onSubmit={e => { e.preventDefault(); jalan() }}><h2 style={{ overflowWrap: 'anywhere' }}>{fs.length > 1 ? `${fs.length} berkas` : fs[0].name}</h2><p className="redup">{bytes(tot)}. {buka ? 'Masukkan kata sandinya untuk membuka.' : 'Isinya diacak dengan AES-256. Tanpa kata sandi, tidak bisa dibuka.'}</p>
      <Kolom label="Kata sandi"><Teks type={lihat ? 'text' : 'password'} value={a} on={setA} autoComplete="off" /></Kolom>{!buka && !lihat && <Kolom label="Ulangi"><Teks type="password" value={b} on={setB} autoComplete="off" /></Kolom>}<Saklar label="Tampilkan kata sandi" value={lihat} on={setLihat} />
      {!buka && !lihat && b && a !== b && <Catatan awas>Kedua kata sandi belum sama.</Catatan>}{!buka && <Catatan awas>Lupa kata sandi berarti isinya hilang selamanya. Berkas aslimu tetap ada, hapus sendiri kalau memang harus.</Catatan>}
      {k.bar ?? <div className="aksi"><Btn jenis="utama" type="submit" disabled={buka ? !a : a.length < 6 || (!lihat && a !== b)}>{buka ? 'Buka gembok' : 'Gembok'}</Btn><Btn onClick={() => setFs([])}>Berkas lain</Btn></div>}</form>
    <Hasil files={jadi} dari="kunci-berkas" /></>
}
