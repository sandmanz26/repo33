import { useState } from 'react'
import { Plus, Trash } from '@phosphor-icons/react'
import { Area, Btn, Catatan, Hasil, IkonBtn, Kolom, Pilih, Teks, useKerja } from '../ui/kit'
import { bersihTeks, catatanHilang, Penulis, jadiPdf } from '../lib/pdf'
import { sisipkan, uid, useStored } from '../lib/store'
import type { Berkas } from '../lib/files'
import { kabar, terhapus } from '../ui/dialog'

interface Butir { id: string; judul: string; tempat: string; waktu: string; isi: string }
interface Cv { nama: string; posisi: string; email: string; telp: string; kota: string; tautan: string; ringkas: string; kerja: Butir[]; didik: Butir[]; organisasi: Butir[]; keahlian: string; bahasa: string; sertifikat: string; gaya: 'tegas' | 'klasik'; en?: boolean }
const AWAL: Cv = { nama: '', posisi: '', email: '', telp: '', kota: '', tautan: '', ringkas: '', kerja: [], didik: [], organisasi: [], keahlian: '', bahasa: '', sertifikat: '', gaya: 'tegas' }

export async function pdfCv(c: Cv) {
  const p = await Penulis.buat(c.gaya === 'klasik', 50), klasik = c.gaya === 'klasik', T = klasik ? 'tengah' as const : 'kiri' as const
  p.teks(c.nama, { size: 23, f: p.bold, rata: T, lh: 1.2 }); if (c.posisi) p.teks(c.posisi, { size: 12.5, rata: T, warna: [.3, .33, .36] })
  // Garis pemisah hanya di antara dua isi pada baris yang sama, tidak menggantung di ujung baris.
  let brs = ''; const kontak = [c.email, c.telp, c.kota, c.tautan].map(x => x.trim()).filter(Boolean)
  for (const x of kontak) { const n = brs ? `${brs}  |  ${x}` : x; if (brs && p.reg.widthOfTextAtSize(bersihTeks(n, p.reg), 9.8) > p.lebar) { p.teks(brs, { size: 9.8, rata: T }); brs = x } else brs = n }
  if (brs) p.teks(brs, { size: 9.8, rata: T, setelah: 4 })
  const J = (id: string, en: string) => (c.en ? en : id)
  const bagian = (j: string) => { p.butuh(62); p.y -= 11; p.teks(j, { size: 12, f: p.bold, lh: 1.3 }); p.garis(.8, .2); p.y -= 5 }
  const daftar = (j: string, l: Butir[]) => {
    const ada = l.filter(b => b.judul || b.tempat); if (!ada.length) return; bagian(j)
    for (const b of ada) {
      p.butuh(44); const lw = b.waktu ? p.reg.widthOfTextAtSize(bersihTeks(b.waktu, p.reg), 9.8) + 12 : 0, muat = lw < p.lebar * .42, w = muat ? lw : 0, y = p.y
      if (b.waktu && muat) { p.teks(b.waktu, { size: 9.8, rata: 'kanan', lh: 1.5 }); p.y = y }
      p.teks(b.judul || b.tempat, { f: p.bold, size: 10.8, w: p.lebar - w }); if (b.judul && b.tempat) p.teks(b.tempat, { f: p.miring, size: 10.2 })
      if (b.waktu && !muat) p.teks(b.waktu, { size: 9.8 })
      for (const s of b.isi.split('\n').map(x => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)) { p.butuh(16); const y = p.y; p.teks('•', { x: p.m + 4, w: 10, size: 10.2 }); p.y = y; p.teks(s, { x: p.m + 16, w: p.lebar - 16, size: 10.2 }) }
      p.y -= 6
    }
  }
  if (c.ringkas.trim()) { bagian(J('Ringkasan', 'Summary')); p.teks(c.ringkas.trim(), { size: 10.3 }) }
  daftar(J('Pengalaman Kerja', 'Work Experience'), c.kerja); daftar(J('Pendidikan', 'Education'), c.didik); daftar(J('Organisasi & Proyek', 'Organizations & Projects'), c.organisasi)
  for (const [j, v] of [[J('Keahlian', 'Skills'), c.keahlian], [J('Bahasa', 'Languages'), c.bahasa], [J('Sertifikat', 'Certifications'), c.sertifikat]] as const) if (v.trim()) { bagian(j); p.teks(v.trim(), { size: 10.3 }) }
  p.d.setTitle(`CV ${c.nama}`); p.d.setAuthor(c.nama)
  return { blob: await jadiPdf(p.d), hlm: p.d.getPageCount() }
}

function Bagian({ judul, l, on, urung, contoh }: { judul: string; l: Butir[]; on: (l: Butir[]) => void; urung: (b: Butir, i: number) => void; contoh: [string, string, string, string] }) {
  const u = (id: string, p: Partial<Butir>) => on(l.map(b => (b.id === id ? { ...b, ...p } : b)))
  return <div className="kotak"><h2>{judul}</h2>{l.map((b, i) => <div key={b.id} style={{ display: 'grid', gap: 10, borderBottom: '1px solid var(--garis)', paddingBottom: 14 }}>
    <Teks aria-label={contoh[0]} placeholder={contoh[0]} value={b.judul} on={v => u(b.id, { judul: v })} /><div className="dua"><Teks aria-label={contoh[1]} placeholder={contoh[1]} value={b.tempat} on={v => u(b.id, { tempat: v })} /><Teks aria-label="Waktu" placeholder={contoh[2]} value={b.waktu} on={v => u(b.id, { waktu: v })} /></div>
    <Area aria-label="Rincian" placeholder={contoh[3]} value={b.isi} on={v => u(b.id, { isi: v })} rows={3} /><div className="aksi kiri">{i > 0 && <Btn kecil onClick={() => { const n = [...l];[n[i - 1], n[i]] = [n[i], n[i - 1]]; on(n) }}>Naikkan</Btn>}<IkonBtn ikon={Trash} label={`Hapus ${b.judul || 'butir ini'}`} onClick={() => { on(l.filter(x => x.id !== b.id)); terhapus(`${b.judul || 'Butir'} dihapus`, () => urung(b, i)) }} /></div></div>)}
    <Btn ikon={Plus} onClick={() => on([...l, { id: uid(), judul: '', tempat: '', waktu: '', isi: '' }])}>Tambah</Btn></div>
}

export default function PembuatCv() {
  const [c, setC] = useStored<Cv>('cv', AWAL), [jadi, setJadi] = useState<{ f: Berkas[]; h: number } | null>(null), k = useKerja(), u = (p: Partial<Cv>) => { setC(o => ({ ...o, ...p })); setJadi(null) }, pulih = (n: 'kerja' | 'didik' | 'organisasi') => (b: Butir, i: number) => { setC(o => ({ ...o, [n]: sisipkan(o[n], b, i) })); setJadi(null) }
  const saran = [c.ringkas.length > 600 && 'Ringkasan terlalu panjang. Perekrut membaca sekilas, cukup 2–3 kalimat.', c.kerja.length > 0 && !c.kerja.some(k => /\d/.test(k.isi)) && 'Pengalamanmu belum memuat angka. “Melayani 80 pelanggan per hari” lebih meyakinkan daripada “melayani pelanggan”.', c.email && !/^\S+@\S+\.\S+$/.test(c.email) && 'Alamat email sepertinya salah ketik.'].filter(Boolean) as string[]
  return <>
    <div className="kotak"><h2>Data diri</h2><Kolom label="Nama lengkap"><Teks value={c.nama} on={v => u({ nama: v })} autoComplete="name" /></Kolom><Kolom label="Posisi yang dituju"><Teks value={c.posisi} on={v => u({ posisi: v })} placeholder="Staf Administrasi" /></Kolom>
      <div className="dua"><Kolom label="Email"><Teks type="email" value={c.email} on={v => u({ email: v })} /></Kolom><Kolom label="Telepon"><Teks type="tel" value={c.telp} on={v => u({ telp: v })} /></Kolom><Kolom label="Kota"><Teks value={c.kota} on={v => u({ kota: v })} /></Kolom><Kolom label="LinkedIn / portofolio"><Teks value={c.tautan} on={v => u({ tautan: v })} /></Kolom></div>
      <Kolom label="Ringkasan"><Area value={c.ringkas} on={v => u({ ringkas: v })} placeholder="Siapa kamu, berapa lama pengalamanmu, dan apa hasil terbaikmu." /></Kolom></div>
    <Bagian judul="Pengalaman kerja" l={c.kerja} on={kerja => u({ kerja })} urung={pulih('kerja')} contoh={['Jabatan', 'Perusahaan', 'Jan 2023 – kini', 'Satu pencapaian per baris, pakai angka']} />
    <Bagian judul="Pendidikan" l={c.didik} on={didik => u({ didik })} urung={pulih('didik')} contoh={['Jurusan', 'Sekolah / kampus', '2019 – 2023', 'IPK, penghargaan (opsional)']} />
    <Bagian judul="Organisasi & proyek" l={c.organisasi} on={organisasi => u({ organisasi })} urung={pulih('organisasi')} contoh={['Peran', 'Organisasi / proyek', '2022', 'Satu hasil per baris']} />
    <div className="kotak"><h2>Lainnya</h2><Kolom label="Keahlian" hint="Pakai kata yang sama dengan di lowongan, supaya terbaca sistem ATS."><Area rows={2} value={c.keahlian} on={v => u({ keahlian: v })} placeholder="Microsoft Excel, pembukuan, SAP" /></Kolom><Kolom label="Bahasa"><Teks value={c.bahasa} on={v => u({ bahasa: v })} placeholder="Indonesia (ibu), Inggris (aktif)" /></Kolom><Kolom label="Sertifikat"><Area rows={2} value={c.sertifikat} on={v => u({ sertifikat: v })} /></Kolom></div>
    {saran.map(s => <Catatan key={s}>{s}</Catatan>)}
    <div className="kotak"><Pilih label="Gaya" value={c.gaya} on={gaya => u({ gaya })} opsi={[['tegas', 'Modern'], ['klasik', 'Klasik']]} /><Pilih label="Judul bagian" value={c.en ? 'en' : 'id'} on={v => u({ en: v === 'en' })} opsi={[['id', 'Indonesia'], ['en', 'Inggris']]} /><p className="redup">Satu kolom tanpa foto dan ikon, format yang paling aman dibaca sistem ATS.</p>
      {k.bar ?? <Btn jenis="utama" onClick={() => (c.nama.trim() ? k.jalan : (kabar('Isi nama lengkapmu dulu.', true), async () => {}))('Menyusun CV', async () => { const r = await pdfCv(c); if (catatanHilang()) kabar(catatanHilang(), true); setJadi({ f: [{ name: `CV ${c.nama.trim()}.pdf`, blob: r.blob }], h: r.hlm }) })}>Buat PDF</Btn>}</div>
    {jadi && <Hasil files={jadi.f} dari="cv" info={jadi.h > 2 ? `${jadi.h} halaman. Untuk pengalaman di bawah 10 tahun, usahakan 1–2 halaman.` : `${jadi.h} halaman.`} />}
  </>
}
