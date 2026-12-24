import { useEffect, useState } from 'react'
import { Plus, ShieldStar, Trash } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, IkonBtn, Kolom, Kosong, Lembar, Teks } from '../ui/kit'
import { Gerbang } from '../ui/gerbang'
import { Pemindai } from '../ui/pemindai'
import { base32, parseOtpauth, totp, type Otp } from '../lib/crypto'
import { bacaKode } from '../lib/qr'
import { keBlob, muatGambar } from '../lib/image'
import { uid } from '../lib/store'
import { kabar, tanya } from '../ui/dialog'

function Baris({ o, hapus }: { o: Otp; hapus: () => void }) {
  const [k, setK] = useState(''), [s, setS] = useState(0)
  useEffect(() => { let c = -1; const f = () => { const t = Date.now() / 1000, n = Math.floor(t / o.periode); setS(o.periode - (t % o.periode)); if (n !== c) { c = n; totp(o).then(setK, () => setK('kunci salah')) } }; f(); const id = setInterval(f, 250); return () => clearInterval(id) }, [o])
  return <li><button type="button" className="utama-b" aria-label={`Salin kode ${o.layanan}`} onClick={() => navigator.clipboard.writeText(k).then(() => kabar('Kode disalin'), () => kabar('Tidak bisa menyalin.', true))}><b>{o.layanan}</b><small>{o.akun}</small><div style={{ fontSize: 34, fontWeight: 750, letterSpacing: '.02em', fontVariantNumeric: 'tabular-nums', color: s < 5 ? 'var(--bahaya)' : undefined }} data-testid="otp">{k.slice(0, k.length / 2)} {k.slice(k.length / 2)}</div></button><svg viewBox="0 0 36 36" width="34" aria-hidden style={{ transform: 'rotate(-90deg)' }}><circle cx="18" cy="18" r="14" fill="none" stroke="var(--garis)" strokeWidth="5" /><circle cx="18" cy="18" r="14" fill="none" stroke={s < 5 ? 'var(--bahaya)' : 'var(--tinta)'} strokeWidth="5" strokeDasharray={88} strokeDashoffset={88 * (1 - s / o.periode)} /></svg><IkonBtn ikon={Trash} label={`Hapus ${o.layanan}`} onClick={hapus} /></li>
}
export default function KodeVerifikasi() {
  const [f, setF] = useState<'kamera' | 'manual' | null>(null), [m, setM] = useState({ layanan: '', akun: '', kunci: '' })
  return <Gerbang>{(isi, set) => { const tambah = (o: Omit<Otp, 'id'>) => { set(x => ({ ...x, otp: [...x.otp, { ...o, id: uid() }] })); setF(null); setM({ layanan: '', akun: '', kunci: '' }); kabar(`${o.layanan} ditambahkan`) }, dari = (t: string) => { try { tambah(parseOtpauth(t)) } catch (e) { kabar((e as Error).message, true); setF('manual') } }
    return <><Btn jenis="utama" ikon={Plus} penuh onClick={() => setF('kamera')}>Tambah akun</Btn><div className="kotak">{isi.otp.length ? <ul className="daftar">{isi.otp.map(o => <Baris key={o.id} o={o} hapus={async () => { if (await tanya({ judul: `Hapus ${o.layanan}?`, isi: 'Matikan dulu verifikasi 2 langkah di situsnya. Kalau tidak, kamu bisa terkunci dari akun itu.', ya: 'Hapus', bahaya: true })) set(x => ({ ...x, otp: x.otp.filter(y => y.id !== o.id) })) }} />)}</ul> : <Kosong ikon={ShieldStar} judul="Belum ada akun">Nyalakan verifikasi 2 langkah di pengaturan keamanan akunmu, lalu pindai QR-nya di sini.</Kosong>}</div>
      <Catatan>Simpan juga kode cadangan dari tiap situs, dan cadangkan data aplikasi ini lewat menu Data & info.</Catatan>
      <Lembar buka={!!f} tutup={() => setF(null)} judul="Tambah akun">{f === 'kamera' && <><Pemindai on={dari} /><AmbilBerkas ringkas terima={['gambar']} label="Dari tangkapan layar" on={async ([x]) => { try { const r = await bacaKode(await keBlob(await muatGambar(x, 2200), 'image/png')); r ? dari(r.text) : kabar('QR tidak terbaca di gambar itu.', true) } catch (e) { kabar((e as Error).message, true) } }} /><Btn onClick={() => setF('manual')}>Ketik kunci manual</Btn></>}
        {f === 'manual' && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); try { if (base32(m.kunci).length < 5) throw new Error('Kuncinya terlalu pendek.'); tambah({ ...m, kunci: m.kunci.replace(/\s/g, '').toUpperCase(), digit: 6, periode: 30, algo: 'SHA-1' }) } catch (x) { kabar((x as Error).message, true) } }}><Kolom label="Layanan"><Teks value={m.layanan} on={layanan => setM({ ...m, layanan })} placeholder="Google" /></Kolom><Kolom label="Akun"><Teks value={m.akun} on={akun => setM({ ...m, akun })} /></Kolom><Kolom label="Kunci rahasia" hint="Biasanya 16 atau 32 huruf dan angka."><Teks value={m.kunci} on={kunci => setM({ ...m, kunci })} autoCapitalize="characters" /></Kolom><Btn jenis="utama" type="submit" disabled={!m.layanan.trim() || !m.kunci.trim()}>Tambah</Btn></form>}</Lembar></> }}</Gerbang>
}
