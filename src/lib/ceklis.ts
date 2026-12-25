export type Jwb = 'ok' | 'tidak' | 'na'
export type Tipe = 'cek' | 'teks' | 'angka' | 'pilih' | 'ttd'
export interface Butir { id: string; t: string; tipe: Tipe; opsi?: string[]; satuan?: string; wajibFoto?: boolean }
export interface Bagian { id: string; nama: string; butir: Butir[] }
export interface Pola { id: string; nama: string; bagian: Bagian[]; ttd: string[]; bawaan?: boolean }
export interface Isi { j?: Jwb; v?: string; ket?: string; foto?: string[] }
export interface Lembar { id: string; pola: Pola; judul: string; tempat: string; mulai: number; selesai?: number; p?: { lat: number; lon: number; acc: number }; isi: Record<string, Isi>; ttd: { peran: string; nama: string; ttd?: string }[] }

export function nilai(l: Pick<Lembar, 'pola' | 'isi'>) {
  let ok = 0, tidak = 0, na = 0, kosong = 0, temuan: { bagian: string; b: Butir; i: Isi }[] = [], kurangFoto = 0
  for (const g of l.pola.bagian) for (const b of g.butir) {
    const i = l.isi[b.id] ?? {}
    if (b.tipe === 'cek') { if (i.j === 'ok') ok++; else if (i.j === 'tidak') { tidak++; temuan.push({ bagian: g.nama, b, i }) } else if (i.j === 'na') na++; else kosong++ } else if (!i.v?.trim()) kosong++
    if (b.wajibFoto && i.j !== 'na' && !i.foto?.length) kurangFoto++
  }
  return { ok, tidak, na, kosong, temuan, kurangFoto, skor: ok + tidak ? Math.round((ok / (ok + tidak)) * 100) : null }
}
/** Pola bisa ditulis atau ditempel sebagai teks: baris berawalan # jadi bagian, sisanya butir. */
export function dariTeks(t: string, id: () => string): Bagian[] {
  const o: Bagian[] = []
  for (const r of t.split('\n').map(x => x.trim()).filter(Boolean)) {
    if (/^#+\s*\S/.test(r)) { o.push({ id: id(), nama: r.replace(/^#+\s*/, ''), butir: [] }); continue }
    if (!o.length) o.push({ id: id(), nama: 'Pemeriksaan', butir: [] })
    const s = r.replace(/^([-*•]|\d+[.)])\s*/, ''), m = s.match(/^(.*?)\s*\[(teks|angka|foto|[^\]]*\/[^\]]*)(?::\s*([^\]]+))?\]$/i), nama = m?.[1] || s, jns = m?.[2].toLowerCase()
    o.at(-1)!.butir.push(!m ? { id: id(), t: nama, tipe: 'cek' } : jns === 'teks' ? { id: id(), t: nama, tipe: 'teks' } : jns === 'angka' ? { id: id(), t: nama, tipe: 'angka', satuan: m[3]?.trim() } : jns === 'foto' ? { id: id(), t: nama, tipe: 'cek', wajibFoto: true } : { id: id(), t: nama, tipe: 'pilih', opsi: m[2].split('/').map(x => x.trim()).filter(Boolean) })
  }
  return o.filter(g => g.butir.length)
}
export const keTeks = (g: Bagian[]) => g.map(b => `# ${b.nama}\n${b.butir.map(x => x.t + (x.tipe === 'teks' ? ' [teks]' : x.tipe === 'angka' ? ` [angka${x.satuan ? ': ' + x.satuan : ''}]` : x.tipe === 'pilih' ? ` [${x.opsi!.join('/')}]` : x.wajibFoto ? ' [foto]' : '')).join('\n')}`).join('\n\n')

const P = (id: string, nama: string, ttd: string[], teks: string): Pola => { let n = 0; return { id, nama, ttd, bawaan: true, bagian: dariTeks(teks, () => `${id}${n++}`) } }
export const BAWAAN: Pola[] = [
  P('kos', 'Serah terima kos atau kontrakan', ['Penyewa', 'Pemilik atau pengelola'], `# Data
Nama penyewa [teks]
Nomor kamar atau unit [teks]
Jenis serah terima [Masuk/Keluar]
Meteran listrik [angka: kWh]
Meteran air [angka: m³]
Kunci diserahkan [angka: buah]
# Kamar
Dinding dan cat [foto]
Lantai [foto]
Plafon, tidak ada bekas bocor
Pintu dan kunci
Jendela dan tirai
Lampu dan stopkontak
AC atau kipas
# Perabot
Kasur dan ranjang [foto]
Lemari
Meja dan kursi
# Kamar mandi
Kloset
Keran dan shower
Saluran air lancar
# Catatan
Kerusakan yang sudah ada sebelumnya [teks]`),
  P('mobil', 'Serah terima mobil atau motor sewa', ['Penyewa', 'Pemilik rental'], `# Kendaraan
Nomor polisi [teks]
Merek dan warna [teks]
Odometer [angka: km]
Bahan bakar [Penuh/Tiga perempat/Setengah/Seperempat/Hampir habis]
# Bodi
Depan [foto]
Sisi kanan [foto]
Belakang [foto]
Sisi kiri [foto]
Kaca dan spion
Ban dan velg
# Kabin dan mesin
Lampu, sein, dan klakson
Rem
AC
Jok dan dasbor
# Kelengkapan
STNK
Ban serep
Dongkrak dan kunci roda
Jas hujan atau helm
# Catatan
Lecet atau penyok yang sudah ada [teks]`),
  P('k3', 'Pemeriksaan K3 harian', ['Pemeriksa', 'Penanggung jawab lokasi'], `# Data
Area yang diperiksa [teks]
Jumlah pekerja [angka: orang]
# Alat pelindung diri
Helm dipakai semua pekerja
Sepatu keselamatan dipakai
Sarung tangan dan kacamata sesuai pekerjaan
Sabuk pengaman dipakai di ketinggian
# Area kerja
Jalur evakuasi tidak terhalang
Rambu dan pembatas terpasang
Material tersusun aman
Penerangan cukup
Kabel listrik tidak terkelupas
# Darurat
APAR ada dan belum kedaluwarsa [foto]
Kotak P3K lengkap
Nomor darurat terpasang
# Catatan
Tindakan yang harus dilakukan [teks]`),
  P('ac', 'Servis AC', ['Teknisi', 'Pelanggan'], `# Unit
Merek dan kapasitas [teks]
Letak unit [teks]
# Sebelum servis
Kondisi awal [foto]
Suhu keluar sebelum servis [angka: °C]
Tekanan freon sebelum servis [angka: psi]
# Pekerjaan
Filter dicuci
Evaporator dicuci
Kondensor dicuci
Saluran pembuangan lancar
Arus kompresor normal
Remote berfungsi
# Setelah servis
Kondisi akhir [foto]
Suhu keluar setelah servis [angka: °C]
Saran perbaikan [teks]`),
  P('bersih', 'Kebersihan toilet dan ruangan', ['Petugas', 'Pengawas'], `# Toilet
Lantai kering dan tidak licin
Kloset dan urinoar bersih
Wastafel dan cermin bersih
Sabun dan tisu tersedia
Tidak berbau
# Ruangan
Lantai disapu dan dipel
Meja dan kursi dilap
Tempat sampah dikosongkan
Kaca bersih`),
  P('rumah', 'Cek rumah sebelum beli atau sewa', ['Pemeriksa'], `# Lokasi
Akses jalan masuk mobil
Bebas banjir menurut tetangga
Sinyal seluler kuat
# Bangunan
Atap dan plafon tidak bocor [foto]
Dinding tidak retak struktur [foto]
Lantai rata
Pintu dan jendela tertutup rapat
# Listrik dan air
Daya listrik [angka: VA]
Semua stopkontak berfungsi
Air keluar deras dan jernih
Saluran pembuangan lancar
# Surat
Sertifikat ada dan namanya cocok
PBB terakhir lunas
PBG atau IMB ada
# Penilaian
Harga yang diminta [angka: rupiah]
Kesan umum [teks]`),
]
