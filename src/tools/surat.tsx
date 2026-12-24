import { useState } from 'react'
import { Copy } from '@phosphor-icons/react'
import { Area, Btn, Catatan, Hasil, Kolom, Teks, useKerja } from '../ui/kit'
import { Penulis, jadiPdf } from '../lib/pdf'
import { useStored } from '../lib/store'
import { dari, tgl, ymd } from '../lib/format'
import type { Berkas } from '../lib/files'
import { kabar } from '../ui/dialog'

type Isian = Record<string, string>
interface Pola { nama: string; judul?: string; isian: [string, string, string?][]; perihal?: string; meterai?: boolean; duaTtd?: [string, string]; isi: (d: Isian) => string; tujuan?: boolean }
const hr = (s?: string) => (s ? dari(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '…')
const v = (d: Isian, k: string) => d[k]?.trim() || '…'
const diri = (d: Isian) => `Nama: ${v(d, 'nama')}\n${d.nik ? `NIK: ${d.nik}\n` : ''}Alamat: ${v(d, 'alamat')}${d.telp ? `\nTelepon: ${d.telp}` : ''}`
export const POLA: Record<string, Pola> = {
  lamaran: { nama: 'Lamaran kerja', tujuan: true, perihal: 'Lamaran pekerjaan', isian: [['posisi', 'Posisi yang dilamar'], ['info', 'Tahu lowongan dari', 'situs perusahaan'], ['pendidikan', 'Pendidikan terakhir', 'S1 Akuntansi Universitas …'], ['pengalaman', 'Pengalaman atau kelebihan', 'dua tahun mengelola pembukuan toko ritel dengan 12 cabang'], ['lampiran', 'Lampiran', 'CV, ijazah, transkrip nilai, KTP']],
    isi: d => `Dengan hormat,\n\nBerdasarkan informasi lowongan yang saya peroleh dari ${v(d, 'info')}, saya bermaksud melamar pekerjaan sebagai ${v(d, 'posisi')} di perusahaan yang Bapak/Ibu pimpin.\n\n${diri(d)}\nPendidikan: ${v(d, 'pendidikan')}\n\nSaya memiliki pengalaman ${v(d, 'pengalaman')}. Saya yakin bekal tersebut dapat saya gunakan untuk memberi hasil nyata pada posisi ini.\n\nSebagai bahan pertimbangan, bersama surat ini saya lampirkan ${v(d, 'lampiran')}.\n\nBesar harapan saya untuk diberi kesempatan wawancara. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.` },
  izin: { nama: 'Izin tidak masuk', tujuan: true, perihal: 'Permohonan izin tidak masuk', isian: [['peran', 'Kelas, jabatan, atau bagian', 'Staf Gudang'], ['alasan', 'Alasan', 'sakit dan perlu beristirahat sesuai anjuran dokter'], ['mulai', 'Mulai tanggal', 'date'], ['sampai', 'Sampai tanggal', 'date']],
    isi: d => `Dengan hormat,\n\nSaya yang bertanda tangan di bawah ini:\n\n${diri(d)}\nJabatan/Kelas: ${v(d, 'peran')}\n\nmemberitahukan bahwa saya tidak dapat hadir pada ${hr(d.mulai)}${d.sampai && d.sampai !== d.mulai ? ` sampai dengan ${hr(d.sampai)}` : ''} karena ${v(d, 'alasan')}.\n\nDemikian surat ini saya sampaikan. Atas izin dan pengertian Bapak/Ibu, saya ucapkan terima kasih.` },
  resign: { nama: 'Pengunduran diri', tujuan: true, perihal: 'Pengunduran diri', isian: [['jabatan', 'Jabatan'], ['akhir', 'Hari kerja terakhir', 'date'], ['alasan', 'Alasan (opsional)', 'melanjutkan pendidikan']],
    isi: d => `Dengan hormat,\n\nMelalui surat ini, saya ${v(d, 'nama')}, dengan jabatan ${v(d, 'jabatan')}, mengajukan pengunduran diri. Hari kerja terakhir saya adalah ${hr(d.akhir)}.\n\n${d.alasan ? `Keputusan ini saya ambil karena ${d.alasan}. ` : ''}Saya berterima kasih atas kesempatan, bimbingan, dan kerja sama selama saya bekerja di perusahaan ini.\n\nSaya siap membantu serah terima pekerjaan hingga hari terakhir saya. Mohon maaf atas segala kekurangan selama saya bertugas, dan semoga perusahaan terus maju.` },
  kuasa: { nama: 'Surat kuasa', judul: 'SURAT KUASA', meterai: true, duaTtd: ['Penerima kuasa', 'Pemberi kuasa'], isian: [['nik', 'NIK kamu'], ['namaB', 'Nama penerima kuasa'], ['nikB', 'NIK penerima kuasa'], ['alamatB', 'Alamat penerima kuasa'], ['untuk', 'Dikuasakan untuk', 'mengambil BPKB kendaraan nomor polisi B 1234 ABC di kantor …']],
    isi: d => `Saya yang bertanda tangan di bawah ini:\n\n${diri(d)}\n\nselanjutnya disebut Pemberi Kuasa, dengan ini memberikan kuasa kepada:\n\nNama: ${v(d, 'namaB')}\nNIK: ${v(d, 'nikB')}\nAlamat: ${v(d, 'alamatB')}\n\nselanjutnya disebut Penerima Kuasa.\n\nKHUSUS\n\nUntuk dan atas nama Pemberi Kuasa: ${v(d, 'untuk')}.\n\nSurat kuasa ini berlaku sejak ditandatangani sampai urusan tersebut selesai, dan tidak dapat dialihkan kepada pihak lain.\n\nDemikian surat kuasa ini dibuat dengan sebenarnya untuk digunakan sebagaimana mestinya.` },
  pernyataan: { nama: 'Pernyataan', judul: 'SURAT PERNYATAAN', meterai: true, isian: [['nik', 'NIK'], ['nyata', 'Menyatakan bahwa', 'belum pernah menikah dan tidak terikat kontrak kerja dengan pihak lain']],
    isi: d => `Saya yang bertanda tangan di bawah ini:\n\n${diri(d)}\n\ndengan ini menyatakan dengan sebenarnya bahwa saya ${v(d, 'nyata')}.\n\nDemikian surat pernyataan ini saya buat dalam keadaan sadar dan tanpa paksaan dari pihak mana pun. Apabila di kemudian hari pernyataan ini tidak benar, saya bersedia menerima akibat sesuai ketentuan yang berlaku.` },
  utang: { nama: 'Perjanjian utang', judul: 'SURAT PERJANJIAN UTANG PIUTANG', meterai: true, duaTtd: ['Pihak Pertama (pemberi pinjaman)', 'Pihak Kedua (peminjam)'], isian: [['nik', 'NIK kamu (pemberi pinjaman)'], ['namaB', 'Nama peminjam'], ['nikB', 'NIK peminjam'], ['alamatB', 'Alamat peminjam'], ['jumlah', 'Jumlah pinjaman', 'Rp5.000.000 (lima juta rupiah)'], ['cara', 'Cara mengembalikan', 'dicicil Rp500.000 per bulan selama 10 bulan melalui transfer bank'], ['tempo', 'Lunas paling lambat', 'date']],
    isi: d => `Pada hari ini, ${hr(ymd())}, yang bertanda tangan di bawah ini:\n\n${diri(d)}\nselanjutnya disebut Pihak Pertama.\n\nNama: ${v(d, 'namaB')}\nNIK: ${v(d, 'nikB')}\nAlamat: ${v(d, 'alamatB')}\nselanjutnya disebut Pihak Kedua.\n\nKedua pihak sepakat atas hal berikut:\n\n1. Pihak Kedua mengaku telah menerima pinjaman uang dari Pihak Pertama sebesar ${v(d, 'jumlah')}.\n2. Pihak Kedua mengembalikan pinjaman tersebut dengan cara ${v(d, 'cara')}.\n3. Pinjaman harus lunas paling lambat ${hr(d.tempo)}.\n4. Apabila terjadi perselisihan, kedua pihak sepakat menyelesaikannya secara musyawarah terlebih dahulu.\n\nPerjanjian ini dibuat rangkap dua, masing-masing bermeterai cukup dan berkekuatan hukum yang sama.` },
}

export default function Surat() {
  const [jns, setJns] = useStored('surat-jenis', 'lamaran'), [semua, setSemua] = useStored<Isian>('surat-data', {}), [ubahan, setUbahan] = useState<string | null>(null), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const p = POLA[jns] ?? POLA.lamaran, isi = ubahan ?? p.isi(semua), set = (key: string, val: string) => { setSemua(o => ({ ...o, [key]: val })); setUbahan(null); setJadi([]) }
  const buat = () => k.jalan('Menyusun surat', async () => {
    const w = await Penulis.buat(true, 68), S = { size: 11.8, lh: 1.5 }, tempat = `${v(semua, 'kota')}, ${tgl(ymd(), { day: 'numeric', month: 'long', year: 'numeric' })}`
    if (p.judul) w.teks(p.judul, { size: 14, f: w.bold, rata: 'tengah', setelah: 18 })
    else { w.teks(tempat, { ...S, rata: 'kanan', setelah: 6 }); w.teks(`Perihal: ${p.perihal}${semua.lampiran && jns === 'lamaran' ? '\nLampiran: 1 berkas' : ''}`, { ...S, setelah: 14 }); w.teks(`Yth. ${v(semua, 'kepada')}\ndi tempat`, { ...S, setelah: 14 }) }
    for (const b of isi.split('\n')) {
      const m = b.match(/^([A-Z][\w/ ]{2,16}): (.+)$/), n = b.match(/^(\d+)\. (.+)$/)
      if (m) { w.butuh(20); const y = w.y; w.teks(m[1], { ...S, x: w.m + 20, w: 110 }); w.y = y; w.teks(': ' + m[2], { ...S, x: w.m + 130, w: w.lebar - 130 }) }
      else if (n) { w.butuh(20); const y = w.y; w.teks(n[1] + '.', { ...S, w: 20 }); w.y = y; w.teks(n[2], { ...S, x: w.m + 20, w: w.lebar - 20, rata: 'penuh' }) }
      else if (b === 'KHUSUS') w.teks(b, { ...S, f: w.bold, rata: 'tengah' })
      else if (!b) w.y -= 9; else w.teks(b, { ...S, rata: 'penuh' })
    }
    w.butuh(150); w.y -= 24; if (p.judul) w.teks(tempat, { ...S, rata: 'kanan', setelah: 8 })
    const y = w.y, L = w.lebar / 2 - 12
    if (p.duaTtd) { const a = jns === 'utang' ? v(semua, 'nama') : v(semua, 'namaB'), b = jns === 'utang' ? v(semua, 'namaB') : v(semua, 'nama');[[p.duaTtd[0], a, w.m], [p.duaTtd[1], b, w.m + w.lebar - L]].forEach(([t, n, x], i) => { w.y = y; w.teks(t as string, { ...S, x: x as number, w: L, rata: 'tengah' }); w.y = y - 62; if (p.meterai && (i || jns === 'utang')) w.teks('Meterai', { size: 9, x: x as number, w: L, rata: 'tengah', warna: [.55, .57, .6] }); w.y = y - 92; w.teks(`(${n})`, { ...S, x: x as number, w: L, rata: 'tengah' }) }) }
    else { const x = w.m + w.lebar - L; w.teks(p.judul ? 'Yang menyatakan,' : 'Hormat saya,', { ...S, x, w: L, rata: 'tengah' }); if (p.meterai) { w.y = y - 58; w.teks('Meterai', { size: 9, x, w: L, rata: 'tengah', warna: [.55, .57, .6] }) } w.y = y - 88; w.teks(v(semua, 'nama'), { ...S, x, w: L, rata: 'tengah' }) }
    setJadi([{ name: `Surat ${p.nama}.pdf`, blob: await jadiPdf(w.d) }])
  })
  return <>
    <div className="pilih lipat" role="radiogroup" aria-label="Jenis surat">{Object.entries(POLA).map(([id, x]) => <button type="button" role="radio" key={id} aria-checked={id === jns} onClick={() => { setJns(id); setUbahan(null); setJadi([]) }}>{x.nama}</button>)}</div>
    <div className="kotak"><h2>Data kamu</h2><Kolom label="Nama"><Teks value={semua.nama ?? ''} on={x => set('nama', x)} /></Kolom><Kolom label="Alamat"><Teks value={semua.alamat ?? ''} on={x => set('alamat', x)} /></Kolom><div className="dua"><Kolom label="Telepon"><Teks type="tel" value={semua.telp ?? ''} on={x => set('telp', x)} /></Kolom><Kolom label="Kota surat"><Teks value={semua.kota ?? ''} on={x => set('kota', x)} /></Kolom></div></div>
    <div className="kotak"><h2>{p.nama}</h2>{p.tujuan && <Kolom label="Kepada"><Teks value={semua.kepada ?? ''} on={x => set('kepada', x)} placeholder="HRD PT Maju Bersama" /></Kolom>}{p.isian.map(([key, l, c]) => <Kolom key={jns + key} label={l}><Teks type={c === 'date' ? 'date' : 'text'} value={semua[key] ?? ''} on={x => set(key, x)} placeholder={c === 'date' ? undefined : c} /></Kolom>)}</div>
    <div className="kotak"><h2>Isi surat</h2><Area rows={16} value={isi} on={x => { setUbahan(x); setJadi([]) }} aria-label="Isi surat" /><div className="aksi kiri">{ubahan !== null && <Btn kecil onClick={() => setUbahan(null)}>Kembalikan ke asal</Btn>}<Btn kecil ikon={Copy} onClick={() => navigator.clipboard.writeText(isi).then(() => kabar('Isi surat disalin'), () => kabar('Tidak bisa menyalin.', true))}>Salin</Btn></div></div>
    {isi.includes('…') && <Catatan>Masih ada bagian kosong, ditandai “…”. Isi dulu supaya tidak ikut tercetak.</Catatan>}
    {p.meterai && <Catatan>Surat ini menyediakan tempat meterai. Untuk perjanjian bernilai besar, minta notaris atau ahli hukum memeriksanya.</Catatan>}
    {k.bar ?? <Btn jenis="utama" penuh disabled={!semua.nama} onClick={buat}>Buat PDF</Btn>}<Hasil files={jadi} dari="surat" />
  </>
}
