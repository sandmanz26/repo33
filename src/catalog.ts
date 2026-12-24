import { lazy, type ComponentType } from 'react'
import * as I from '@phosphor-icons/react'
import type { Jenis } from './lib/files'

export const KATEGORI = [
  { id: 'dokumen', nama: 'Dokumen', isi: 'Pindai, gabung, kompres PDF, CV, dan 7 lagi', warna: 'biru' },
  { id: 'foto', nama: 'Foto', isi: 'Kompres, pas foto, hapus latar, dan 4 lagi', warna: 'oranye' },
  { id: 'uang', nama: 'Uang', isi: 'Anggaran, patungan, invoice, dan 3 lagi', warna: 'hijau' },
  { id: 'diri', nama: 'Diri', isi: 'Kebiasaan, fokus, hafalan, dan 4 lagi', warna: 'kuning' },
  { id: 'suara', nama: 'Suara & video', isi: 'Potong lagu, kompres video, dan 4 lagi', warna: 'merah' },
  { id: 'kunci', nama: 'Kode & kunci', isi: 'Kode QR, sandi, kode 2 langkah, dan 2 lagi', warna: 'grafit' },
] as const
export type Kat = (typeof KATEGORI)[number]['id']

export interface Alat {
  id: string; nama: string; kat: Kat; ikon: I.Icon; singkat: string; cari: string
  terima?: Jenis[]
  /** Aplikasi berbayar yang digantikan. harga hanya diisi kalau ada sumbernya di docs/RISET.md. */
  ganti?: string; harga?: string
  /** Batas yang harus diketahui pengguna sebelum mengandalkan alat ini. */
  jujur?: string
  layar: ComponentType
}
const L = (f: () => Promise<{ default: ComponentType }>) => lazy(f)

export const ALAT: Alat[] = [
  // ---- Dokumen
  { id: 'pindai', nama: 'Pindai dokumen', kat: 'dokumen', ikon: I.Scan, singkat: 'Foto kertas jadi PDF rapi, lurus, tanpa bayangan', cari: 'scan scanner camscanner kamera ktp kk ijazah', terima: ['gambar'], ganti: 'CamScanner Premium', harga: '$49,99 per tahun', layar: L(() => import('./tools/pindai')) },
  { id: 'gabung', nama: 'Gabung PDF & foto', kat: 'dokumen', ikon: I.FilePlus, singkat: 'Satukan banyak PDF dan foto jadi satu PDF', cari: 'merge jpg to pdf foto ke pdf satukan', terima: ['pdf', 'gambar'], ganti: 'iLovePDF Premium', harga: '$60 per tahun', layar: L(() => import('./tools/gabung')) },
  { id: 'atur', nama: 'Atur halaman PDF', kat: 'dokumen', ikon: I.SquaresFour, singkat: 'Pisah, hapus, putar, dan urutkan halaman', cari: 'split pisah rotate hapus halaman ekstrak urut', terima: ['pdf'], ganti: 'Smallpdf Pro', harga: '±$10–15 per bulan', layar: L(() => import('./tools/atur')) },
  { id: 'kompres-pdf', nama: 'Kompres PDF', kat: 'dokumen', ikon: I.FileArrowDown, singkat: 'Kecilkan PDF sampai muat di batas unggah', cari: 'kecil perkecil 200kb 500kb 1mb compress kecilkan ukuran kb mb cpns lamaran', terima: ['pdf'], ganti: 'iLovePDF Premium', harga: '$60 per tahun', jujur: 'PDF yang isinya hanya teks memang sudah kecil dan sulit dikecilkan lagi.', layar: L(() => import('./tools/kompres-pdf')) },
  { id: 'tanda-tangan', nama: 'Tanda tangan PDF', kat: 'dokumen', ikon: I.Signature, singkat: 'Bubuhkan tanda tangan, nama, dan tanggal', cari: 'sign ttd paraf docusign isi formulir', terima: ['pdf'], ganti: 'Aplikasi tanda tangan PDF', jujur: 'Ini tanda tangan bergambar, bukan tanda tangan elektronik tersertifikasi (PSrE).', layar: L(() => import('./tools/tanda-tangan')) },
  { id: 'pdf-gambar', nama: 'PDF ke gambar', kat: 'dokumen', ikon: I.FileJpg, singkat: 'Tiap halaman jadi JPG atau PNG tajam', cari: 'pdf to jpg png konversi', terima: ['pdf'], ganti: 'iLovePDF Premium', harga: '$60 per tahun', layar: L(() => import('./tools/pdf-gambar')) },
  { id: 'kunci-pdf', nama: 'Kunci & buka PDF', kat: 'dokumen', ikon: I.FileLock, singkat: 'Pasang atau lepas kata sandi PDF', cari: 'hilangkan sandi buka password enkripsi slip gaji rekening koran lepas sandi unlock', terima: ['pdf'], ganti: 'Smallpdf Pro', harga: '±$10–15 per bulan', jujur: 'Untuk membuka kunci, kamu tetap harus tahu kata sandinya.', layar: L(() => import('./tools/kunci-pdf')) },
  { id: 'cap-pdf', nama: 'Cap & nomor PDF', kat: 'dokumen', ikon: I.Stamp, singkat: 'Tambah tanda air dan nomor halaman', cari: 'halaman pdf romawi watermark tanda air page number skripsi rahasia', terima: ['pdf'], ganti: 'iLovePDF Premium', harga: '$60 per tahun', layar: L(() => import('./tools/cap-pdf')) },
  { id: 'teks', nama: 'Foto ke teks', kat: 'dokumen', ikon: I.TextT, singkat: 'Salin tulisan dari foto atau PDF hasil scan', cari: 'gambar jadi teks ketik ocr salin tulisan text scanner', terima: ['gambar', 'pdf'], ganti: 'CamScanner Premium', harga: '$49,99 per tahun', jujur: 'Akurat untuk tulisan cetak yang jelas. Tulisan tangan belum bisa.', layar: L(() => import('./tools/teks')) },
  { id: 'cv', nama: 'Pembuat CV', kat: 'dokumen', ikon: I.IdentificationCard, singkat: 'CV ramah ATS, langsung unduh PDF', cari: 'resume lamaran kerja ats daftar riwayat hidup zety', ganti: 'Zety', harga: '±$25,95 per 4 minggu', layar: L(() => import('./tools/cv')) },
  { id: 'surat', nama: 'Pembuat surat', kat: 'dokumen', ikon: I.EnvelopeSimple, singkat: 'Lamaran, izin, kuasa, pernyataan, resign', cari: 'perjanjian utang hutang meterai template surat lamaran kerja izin sakit kuasa pernyataan pengunduran diri', ganti: 'Paket template surat', layar: L(() => import('./tools/surat')) },
  // ---- Foto
  { id: 'kompres-foto', nama: 'Kompres foto', kat: 'foto', ikon: I.ArrowsInSimple, singkat: 'Kecilkan ke 200 KB atau ukuran berapa pun', cari: 'kecil perkecil ukuran file 200kb 100kb compress resize kb cpns sscasn heic jpg webp png konversi ubah ukuran', terima: ['gambar'], ganti: 'Aplikasi kompres foto premium', layar: L(() => import('./tools/kompres-foto')) },
  { id: 'pas-foto', nama: 'Pas foto', kat: 'foto', ikon: I.UserFocus, singkat: 'Latar merah atau biru, siap cetak 2×3, 3×4, 4×6', cari: '3x4 2x3 4x6 ganti latar merah biru background ijazah lamaran passport photo latar merah biru cetak 4r studio', terima: ['gambar'], ganti: 'Studio foto & aplikasi pas foto', layar: L(() => import('./tools/pas-foto')) },
  { id: 'hapus-latar', nama: 'Hapus latar', kat: 'foto', ikon: I.Selection, singkat: 'Potong objek dari latarnya, resolusi penuh', cari: 'background putih hilangkan remove background bg transparan png produk jualan', terima: ['gambar'], ganti: 'remove.bg', harga: '±$9 per bulan untuk 40 foto', jujur: 'Rambut halus dan benda tembus pandang kadang perlu dirapikan dengan kuas.', layar: L(() => import('./tools/hapus-latar')) },
  { id: 'sensor', nama: 'Sensor foto', kat: 'foto', ikon: I.EyeSlash, singkat: 'Tutup NIK, wajah, atau nomor sebelum dibagikan', cari: 'blur mosaik tutup nomor rekening censor', terima: ['gambar'], ganti: 'Aplikasi blur foto premium', layar: L(() => import('./tools/sensor')) },
  { id: 'cap-ktp', nama: 'Cap KTP', kat: 'foto', ikon: I.ShieldCheck, singkat: 'Beri tanda tujuan agar foto KTP tak disalahgunakan', cari: 'watermark ktp pinjol aman verifikasi', terima: ['gambar'], jujur: 'Menyulitkan penyalahgunaan, tetapi tidak menjamin. Tetap kirim KTP hanya ke pihak yang kamu percaya.', layar: L(() => import('./tools/cap-ktp')) },
  { id: 'metadata', nama: 'Hapus jejak foto', kat: 'foto', ikon: I.MapPinLine, singkat: 'Lihat dan hapus lokasi GPS yang tersimpan di foto', cari: 'exif metadata gps lokasi privasi', terima: ['gambar'], ganti: 'Aplikasi penghapus EXIF', layar: L(() => import('./tools/metadata')) },
  { id: 'feed', nama: 'Grid Instagram', kat: 'foto', ikon: I.GridNine, singkat: 'Satu foto jadi grid 3×3 atau carousel sambung', cari: 'instagram grid carousel swipe puzzle', terima: ['gambar'], ganti: 'Aplikasi grid Instagram', layar: L(() => import('./tools/feed')) },
  // ---- Uang
  { id: 'keuangan', nama: 'Catat keuangan', kat: 'uang', ikon: I.Wallet, singkat: 'Uang masuk, keluar, dan anggaran per kategori', cari: 'dompet catatan uang tabungan budget pengeluaran pemasukan money manager lover ynab anggaran', ganti: 'YNAB', harga: '$109 per tahun', jujur: 'Dicatat manual. Tidak tersambung ke rekening bank mana pun.', layar: L(() => import('./tools/keuangan')) },
  { id: 'patungan', nama: 'Patungan', kat: 'uang', ikon: I.UsersThree, singkat: 'Bagi tagihan rombongan, hitung siapa bayar siapa', cari: 'bayar bareng struk hutang makan split bill bagi tagihan utang teman splitwise', ganti: 'Splitwise Pro', harga: '±$40–50 per tahun', layar: L(() => import('./tools/patungan')) },
  { id: 'invoice', nama: 'Invoice', kat: 'uang', ikon: I.Receipt, singkat: 'Tagihan rapi berlogo, jumlahnya tak dibatasi', cari: 'kuitansi kwitansi struk bukti bayar faktur tagihan nota freelance penawaran', ganti: 'Invoice Simple Premium', harga: '$21,99 per bulan', layar: L(() => import('./tools/invoice')) },
  { id: 'langganan', nama: 'Pantau langganan', kat: 'uang', ikon: I.CalendarCheck, singkat: 'Lihat semua langganan dan kapan ditagih', cari: 'subscription netflix spotify tagihan bulanan trial', ganti: 'Aplikasi pelacak langganan', layar: L(() => import('./tools/langganan')) },
  { id: 'gaji', nama: 'Gaji bersih', kat: 'uang', ikon: I.Money, singkat: 'Potongan PPh 21 TER, BPJS, THR, dan Desember', cari: 'pph21 pajak bpjs take home pay thr ter slip', jujur: 'Untuk pegawai tetap yang bekerja setahun penuh. Angka resmi tetap dari bagian penggajian kantormu.', layar: L(() => import('./tools/gaji')) },
  { id: 'cicilan', nama: 'Simulasi cicilan', kat: 'uang', ikon: I.HouseLine, singkat: 'KPR bunga bertahap, bunga flat, pelunasan cepat', cari: 'kpr kredit pinjaman anuitas flat efektif rumah motor', jujur: 'Bank bisa menambah biaya admin, provisi, dan asuransi di luar hitungan ini.', layar: L(() => import('./tools/cicilan')) },
  // ---- Diri
  { id: 'kebiasaan', nama: 'Kebiasaan', kat: 'diri', ikon: I.CheckSquare, singkat: 'Bangun rutinitas, tanpa batas jumlah', cari: 'habit tracker streak minum air olahraga', ganti: 'Habitify Pro', harga: '$49,99 per tahun', layar: L(() => import('./tools/kebiasaan')) },
  { id: 'fokus', nama: 'Fokus', kat: 'diri', ikon: I.Timer, singkat: 'Pomodoro dengan catatan jam fokus harian', cari: 'pomodoro belajar kerja timer forest', ganti: 'Aplikasi timer fokus premium', layar: L(() => import('./tools/fokus')) },
  { id: 'hafalan', nama: 'Kartu hafalan', kat: 'diri', ikon: I.Cards, singkat: 'Ulangan berjarak yang tahu kapan kamu akan lupa', cari: 'flashcard anki quizlet belajar kosakata srs fsrs', ganti: 'AnkiMobile', harga: '$24,99 sekali bayar', layar: L(() => import('./tools/hafalan')) },
  { id: 'puasa', nama: 'Puasa berkala', kat: 'diri', ikon: I.ForkKnife, singkat: 'Timer 16:8, 18:6, atau atur sendiri', cari: 'intermittent fasting diet zero', ganti: 'Aplikasi puasa premium', jujur: 'Bukan nasihat medis. Kalau hamil, menyusui, diabetes, atau punya riwayat gangguan makan, tanya dokter dulu.', layar: L(() => import('./tools/puasa')) },
  { id: 'siklus', nama: 'Siklus haid', kat: 'diri', ikon: I.Drop, singkat: 'Perkiraan haid berikutnya, datanya hanya di HP ini', cari: 'menstruasi period tracker flo masa subur ovulasi', ganti: 'Flo Premium', harga: '±$39,99 per tahun', jujur: 'Hanya perkiraan. Jangan dipakai sebagai alat kontrasepsi.', layar: L(() => import('./tools/siklus')) },
  { id: 'interval', nama: 'Timer latihan', kat: 'diri', ikon: I.Barbell, singkat: 'Tabata dan HIIT dengan aba-aba suara', cari: 'workout hiit tabata olahraga interval gym', ganti: 'Aplikasi interval timer premium', layar: L(() => import('./tools/interval')) },
  { id: 'napas', nama: 'Latihan napas', kat: 'diri', ikon: I.Wind, singkat: 'Pola 4-7-8, kotak, dan napas teratur', cari: 'breathing meditasi calm tidur cemas', ganti: 'Calm Premium', layar: L(() => import('./tools/napas')) },
  // ---- Suara & video
  { id: 'suara-latar', nama: 'Suara latar', kat: 'suara', ikon: I.CloudRain, singkat: 'Racik hujan, ombak, dan derau untuk tidur', cari: 'white noise brown noise hujan tidur calm bayi relaksasi', ganti: 'Calm Premium', layar: L(() => import('./tools/suara-latar')) },
  { id: 'potong-audio', nama: 'Potong audio', kat: 'suara', ikon: I.Scissors, singkat: 'Nada dering, trim, dan video ke MP3', cari: 'ambil lagu dari video musik suara ringtone mp3 cutter video to mp3 trim lagu', terima: ['audio', 'video'], ganti: 'Aplikasi ringtone premium', layar: L(() => import('./tools/potong-audio')) },
  { id: 'kompres-video', nama: 'Kompres video', kat: 'suara', ikon: I.FilmStrip, singkat: 'Kecilkan dan potong video, tanpa cap air', cari: 'kecil perkecil status wa compress video whatsapp mb trim kecilkan mp4', terima: ['video'], ganti: 'Aplikasi kompres video premium', jujur: 'Kecepatannya bergantung pada HP. Biarkan layar menyala selama proses.', layar: L(() => import('./tools/kompres-video')) },
  { id: 'teleprompter', nama: 'Teleprompter', kat: 'suara', ikon: I.VideoCamera, singkat: 'Baca naskah sambil merekam diri', cari: 'naskah prompter rekam video konten creator', ganti: 'Aplikasi teleprompter premium', layar: L(() => import('./tools/teleprompter')) },
  { id: 'tuner', nama: 'Tuner', kat: 'suara', ikon: I.Guitar, singkat: 'Setem gitar, ukulele, bass, dan biola', cari: 'stem gitar guitartuna nada chromatic ukulele bass', ganti: 'GuitarTuna Pro', layar: L(() => import('./tools/tuner')) },
  { id: 'metronom', nama: 'Metronom', kat: 'suara', ikon: I.Metronome, singkat: 'Ketukan presisi, birama, dan tap tempo', cari: 'metronome bpm tempo drum', ganti: 'Pro Metronome', layar: L(() => import('./tools/metronom')) },
  // ---- Kode & kunci
  { id: 'buat-qr', nama: 'Buat QR', kat: 'kunci', ikon: I.QrCode, singkat: 'QR berlogo yang tak pernah kedaluwarsa', cari: 'sandi wifi tautan link menu qr code generator wifi whatsapp vcard kontak logo', ganti: 'QR Code Generator Pro', harga: '±$133 per tahun', layar: L(() => import('./tools/buat-qr')) },
  { id: 'pindai-qr', nama: 'Pindai QR & barcode', kat: 'kunci', ikon: I.Barcode, singkat: 'Lihat isi tautan sebelum membukanya', cari: 'scan qr scanner barcode wifi', terima: ['gambar'], ganti: 'Aplikasi pemindai QR', harga: '$4–10 per minggu', layar: L(() => import('./tools/pindai-qr')) },
  { id: 'kunci-berkas', nama: 'Kunci berkas', kat: 'kunci', ikon: I.LockKey, singkat: 'Gembok foto, video, atau berkas apa pun dengan kata sandi', cari: 'encrypt enkripsi file locker sembunyikan foto rahasia aes', terima: ['gambar', 'pdf', 'video', 'audio', 'lain'], ganti: 'Aplikasi pengunci berkas premium', jujur: 'Berkas .kunci hanya bisa dibuka lewat Laci. Kalau kata sandinya lupa, isinya tidak bisa dikembalikan siapa pun. Berkas aslinya tidak ikut terhapus.', layar: L(() => import('./tools/kunci-berkas')) },
  { id: 'brankas', nama: 'Brankas sandi', kat: 'kunci', ikon: I.Vault, singkat: 'Kata sandi dan catatan rahasia terenkripsi', cari: 'password manager generator 1password bitwarden catatan rahasia', ganti: '1Password', harga: '$47,88 per tahun', jujur: 'Kata sandi utama tidak bisa dipulihkan siapa pun. Tidak ada isi otomatis di aplikasi lain.', layar: L(() => import('./tools/brankas')) },
  { id: 'otp', nama: 'Kode verifikasi', kat: 'kunci', ikon: I.ShieldStar, singkat: 'Kode 2 langkah, terenkripsi dan bisa dicadangkan', cari: '2fa authenticator totp google authenticator dua langkah otp', ganti: 'Aplikasi authenticator berbayar', layar: L(() => import('./tools/otp')) },
]

export const cariAlat = (id: string) => ALAT.find(a => a.id === id)
export const warnaKat = (k: Kat) => KATEGORI.find(x => x.id === k)!.warna
const urutLanjut = ['kompres-pdf', 'kunci-pdf', 'tanda-tangan', 'cap-pdf', 'kompres-foto', 'cap-ktp', 'sensor', 'hapus-latar', 'gabung']
const urutan = (a: Alat) => { const i = urutLanjut.indexOf(a.id); return i < 0 ? 99 : i }
export const alatPenerima = (j: Jenis, kecuali?: string) => ALAT.filter(a => a.terima?.includes(j) && a.id !== kecuali && a.id !== 'pindai-qr' && a.id !== 'pindai').sort((a, b) => urutan(a) - urutan(b)).slice(0, 7)

/* ---------- Pencarian ----------
   Orang mengetik masalahnya, bukan nama alat: "ngecilin foto", "foto 3x4", "bayar bareng". */
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/×/g, 'x').replace(/[^a-z0-9]+/g, ' ').trim()
const ABAI = new Set('ke jadi dari di yang untuk dan atau cara mau aplikasi app alat tool bikin buat biar supaya agar dengan pakai saya aku ingin gratis online dong tolong menjadi sebuah punya'.split(' '))
const SAMA: Record<string, string> = { hutang: 'utang', kwitansi: 'kuitansi', gambar: 'foto', photo: 'foto', picture: 'foto', image: 'foto', password: 'sandi', pasword: 'sandi', background: 'latar', bg: 'latar', kompresi: 'kompres', compress: 'kompres', compres: 'kompres', kompress: 'kompres', kecil: 'kompres', kecilkan: 'kompres', ringankan: 'kompres', perkecil: 'kompres', gabungin: 'gabung', satukan: 'gabung', gede: 'besar', bareng: 'patungan', tulisan: 'teks', text: 'teks', scan: 'pindai', scanner: 'pindai', scaner: 'pindai', musik: 'lagu', film: 'video', duit: 'uang', sensor: 'sensor', haid: 'haid', mens: 'haid', menstruasi: 'haid', sign: 'ttd' }
/** Bentuk dasar yang mungkin dari sebuah kata berimbuhan, termasuk ragam lisan: ngecilin, dipotong, menggabungkan. */
export function dasar(k: string): string[] {
  const o = new Set([k]), tambah = (x: string) => { if (x.length > 2) o.add(x) }
  for (const a of [...o]) for (const s of ['kan', 'nya', 'in', 'an', 'i']) if (a.endsWith(s) && a.length - s.length > 3) tambah(a.slice(0, -s.length))
  for (const a of [...o]) for (const [p, g] of [['menge', ''], ['meng', ''], ['meng', 'k'], ['meny', 's'], ['mem', ''], ['mem', 'p'], ['men', ''], ['men', 't'], ['me', ''], ['nge', ''], ['ng', ''], ['ng', 'k'], ['ny', 's'], ['di', ''], ['per', ''], ['pem', ''], ['pem', 'p'], ['peng', ''], ['pen', ''], ['pe', ''], ['ber', ''], ['ter', '']]) if (a.startsWith(p) && a.length - p.length > 2) tambah(g + a.slice(p.length))
  for (const a of [...o]) if (SAMA[a]) o.add(SAMA[a])
  return [...o]
}
export function saring(q: string) {
  const semua = norm(q).split(' ').filter(Boolean), inti = semua.filter(k => !ABAI.has(k)), kata = inti.length ? inti : semua; if (!kata.length) return []
  const skor = ALAT.map(a => {
    const n = norm(a.nama).split(' '), rest = norm(`${a.singkat} ${a.cari} ${a.ganti ?? ''} ${a.kat}`).split(' '); let s = 0, kena = 0
    for (const k of kata) { let b = 0; for (const [i, d] of dasar(k).entries()) { const m = i ? .8 : 1; if (n.some(w => w === d)) b = Math.max(b, 6 * m); else if (n.some(w => w.startsWith(d))) b = Math.max(b, 5 * m); else if (rest.includes(d)) b = Math.max(b, 4 * m); else if (d.length > 1 && rest.some(w => w.startsWith(d))) b = Math.max(b, 2.5 * m) } if (b) { kena++; s += b } }
    return { a, s, kena }
  }).filter(x => x.kena), maks = Math.max(0, ...skor.map(x => x.kena))
  // Semua kata cocok lebih dulu; kalau tidak ada, yang paling banyak cocok.
  return skor.filter(x => x.kena === maks).sort((x, y) => y.s - x.s).map(x => x.a)
}
/** Yang sering dicari tetapi memang tidak ada. Lebih baik bilang terus terang daripada menampilkan alat yang salah. */
const TIDAK_ADA: [RegExp, string][] = [
  [/\b(word|docx?)\b/, 'Laci belum bisa mengubah PDF ke Word. Untuk mengambil tulisannya, pakai Foto ke teks.'],
  [/\b(excel|xlsx?)\b/, 'Laci belum bisa membuka atau membuat berkas Excel. Beberapa alat Uang bisa mengekspor CSV yang bisa dibuka di Excel.'],
  [/\b(terjemah\w*|translate|vpn|download\w*|unduh\w*)\b/, 'Itu butuh server, sedangkan Laci bekerja sepenuhnya di HP ini.'],
]
export const tidakAda = (q: string) => TIDAK_ADA.find(([r]) => r.test(norm(q)))?.[1]
