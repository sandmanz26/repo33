import { useEffect, useState, type ReactNode } from 'react'
import { Fingerprint, LockKey } from '@phosphor-icons/react'
import { Btn, Catatan, Kolom, Teks, useKerja } from './kit'
import { delVal, getVal, saatDiubahTabLain, setVal, useStored } from '../lib/store'
import { buka, dariMentah, kunci, kunciMentah, saltBaru, turunkan, fromB64, type Otp, type Sandi } from '../lib/crypto'
import { Hp } from '../lib/hp'
import { native } from '../lib/files'
import { kabar, mintaTeks, tanya } from './dialog'

export interface Rahasia { id: string; nama: string; akun: string; sandi: string; situs: string; catatan: string; ubah: number }
export interface IsiBrankas { rahasia: Rahasia[]; otp: Otp[] }
/* Kunci hanya hidup di memori. Layar tertutup lebih dari satu menit = terkunci lagi. */
let kini: { key: CryptoKey; salt: Uint8Array; isi: IsiBrankas } | null = null, antre: Promise<unknown> = Promise.resolve(), pergiSejak = 0
const dengar = new Set<() => void>(), siar = () => dengar.forEach(f => f())
export const kunciSekarang = () => { kini = null; siar() }
// Isi di memori sudah usang kalau tab lain menulis brankas, jadi minta dibuka lagi.
saatDiubahTabLain('brankas', kunciSekarang)
document.addEventListener('visibilitychange', () => { if (document.hidden) pergiSejak = Date.now(); else if (kini && Date.now() - pergiSejak > 60_000) kunciSekarang() })
function tulis(isi: IsiBrankas) { if (!kini) return; kini = { ...kini, isi }; siar(); const { key, salt } = kini; antre = antre.then(async () => setVal('brankas', await kunci(isi, key, salt))) }


/* Sidik jari hanya jalan pintas: yang dititipkan ke chip HP adalah kunci brankas, bukan kata sandinya. Kata sandi utama tetap berlaku dan tetap satu-satunya jalan pemulihan. */
const BIO = 'brankas'
export const lepasBio = async () => { if (native) await Hp.bioHapus({ nama: BIO }).catch(() => {}) }
async function pasangBio(sandi: string) {
  const s = getVal<Sandi | null>('brankas', null); if (!s) return; const key = await turunkan(sandi, fromB64(s.salt), s.iter, true)
  try { await buka(s, key) } catch { throw new Error('Kata sandi salah.') }
  await Hp.bioSimpan({ nama: BIO, data: JSON.stringify({ salt: s.salt, kunci: await kunciMentah(key) }), judul: 'Aktifkan sidik jari' })
}
async function bukaBio() {
  const d = JSON.parse((await Hp.bioBuka({ nama: BIO, judul: 'Buka brankas' })).data) as { salt: string; kunci: string }, s = getVal<Sandi | null>('brankas', null)
  if (!s || s.salt !== d.salt) { await lepasBio(); throw new Error('Kata sandi utama sudah berubah. Masuk dengan kata sandi, lalu aktifkan lagi sidik jarinya.') }
  const key = await dariMentah(d.kunci); kini = { key, salt: fromB64(s.salt), isi: await buka<IsiBrankas>(s, key) }; siar()
}

export function Gerbang({ children }: { children: (isi: IsiBrankas, set: (f: (o: IsiBrankas) => IsiBrankas) => void) => ReactNode }) {
  const [ada] = useStored<Sandi | null>('brankas', null), [, tik] = useState(0), [a, setA] = useState(''), [b, setB] = useState(''), [salah, setSalah] = useState(''), [bio, setBio] = useState({ bisa: false, ada: false }), k = useKerja()
  useEffect(() => { const f = () => tik(x => x + 1); dengar.add(f); return () => void dengar.delete(f) }, [])
  const cekBio = () => { if (native) Hp.bioAda({ nama: BIO }).then(setBio, () => {}) }
  useEffect(cekBio, [])
  const jari = () => k.jalan('Membuka brankas', async () => { setSalah(''); try { await bukaBio() } catch (e) { cekBio(); if ((e as { code?: string }).code !== 'BATAL') setSalah((e as Error).message) } })
  if (kini) return <>{children(kini.isi, f => tulis(f(kini!.isi)))}<div className="aksi"><Btn ikon={LockKey} onClick={kunciSekarang}>Kunci sekarang</Btn><Btn onClick={async () => { const s = await mintaTeks({ judul: 'Kata sandi utama baru', isi: 'Minimal 8 karakter. Yang lama langsung tidak berlaku.', rahasia: true, ya: 'Ganti' }); if (s === null) return; if (s.length < 8) return void setSalah('Minimal 8 karakter.'); const u = await mintaTeks({ judul: 'Ulangi kata sandi baru', rahasia: true, ya: 'Ganti' }); if (u !== s) return void setSalah('Keduanya tidak sama. Kata sandi lama masih berlaku.'); setSalah(''); const salt = saltBaru(), key = await turunkan(s, salt); if (!kini) return kabar('Brankas keburu terkunci, jadi kata sandinya belum diganti. Buka lagi, lalu ulangi.', true); kini = { ...kini, key, salt }; tulis(kini.isi); await lepasBio(); cekBio(); kabar(bio.ada ? 'Kata sandi utama diganti. Aktifkan lagi sidik jarinya.' : 'Kata sandi utama diganti') }}>Ganti kata sandi utama</Btn>{bio.bisa && <Btn ikon={Fingerprint} onClick={async () => { setSalah(''); if (bio.ada) { await lepasBio(); cekBio(); return kabar('Sidik jari dimatikan') } const s = await mintaTeks({ judul: 'Ketik kata sandi utama', isi: 'Untuk memastikan ini kamu. Siapa pun yang sidik jari atau wajahnya terdaftar di HP ini bisa membuka brankas.', rahasia: true, ya: 'Aktifkan' }); if (s === null) return; try { await pasangBio(s); kabar('Brankas bisa dibuka dengan sidik jari') } catch (e) { if ((e as { code?: string }).code !== 'BATAL') setSalah((e as Error).message) } cekBio() }}>{bio.ada ? 'Matikan sidik jari' : 'Buka dengan sidik jari'}</Btn>}</div>{salah && <Catatan awas>{salah}</Catatan>}</>
  const masuk = () => k.jalan(ada ? 'Membuka brankas' : 'Membuat brankas', async () => {
    setSalah('')
    if (!ada) { if (a.length < 8) return setSalah('Minimal 8 karakter.'); if (a !== b) return setSalah('Kedua kata sandi tidak sama.'); const salt = saltBaru(), key = await turunkan(a, salt); kini = { key, salt, isi: { rahasia: [], otp: [] } }; tulis(kini.isi) }
    else { const s = getVal<Sandi>('brankas', ada), salt = fromB64(s.salt), key = await turunkan(a, salt, s.iter); try { kini = { key, salt, isi: await buka<IsiBrankas>(s, key) } } catch { return setSalah('Kata sandi salah.') } }
    setA(''); setB(''); siar()
  })
  return <form className="kotak" onSubmit={e => { e.preventDefault(); masuk() }}><LockKey size={40} weight="duotone" /><h2>{ada ? 'Brankas terkunci' : 'Buat kata sandi utama'}</h2>
    {!ada && <p className="redup">Minimal 8 karakter. Satu kata sandi untuk membuka semua rahasiamu. Kalimat empat atau lima kata lebih kuat dan lebih mudah diingat daripada kata pendek dengan simbol.</p>}
    <Kolom label="Kata sandi utama"><Teks type="password" value={a} on={setA} autoFocus autoComplete={ada ? 'current-password' : 'new-password'} /></Kolom>{!ada && <Kolom label="Ulangi"><Teks type="password" value={b} on={setB} autoComplete="new-password" /></Kolom>}{salah && <Catatan awas>{salah}</Catatan>}{!ada && <Catatan awas>Kalau lupa, isinya tidak bisa dipulihkan oleh siapa pun, termasuk pembuat aplikasi ini. Tulis di kertas dan simpan di tempat aman.</Catatan>}
    {ada && bio.ada && bio.bisa && !k.sibuk && <Btn jenis="utama" ikon={Fingerprint} onClick={jari}>Pakai sidik jari</Btn>}
    {k.bar ?? <Btn jenis={ada && bio.ada && bio.bisa ? '' : 'utama'} type="submit" disabled={!a}>{ada ? 'Buka' : 'Buat brankas'}</Btn>}{ada && <Btn jenis="polos" onClick={async () => { if (await tanya({ judul: 'Hapus seluruh isi brankas?', isi: 'Semua kata sandi dan kode verifikasi di dalamnya hilang selamanya. Lakukan hanya kalau kamu sudah pasti lupa kata sandinya.', ya: 'Hapus semuanya', bahaya: true })) { delVal('brankas'); await lepasBio(); cekBio(); siar() } }}>Lupa kata sandi</Btn>}</form>
}
