/* Posisi matahari (NOAA/Meeus) dan waktu salat dengan kriteria yang dipakai Kementerian Agama. */
const rad = Math.PI / 180, sin = (d: number) => Math.sin(d * rad), cos = (d: number) => Math.cos(d * rad), tan = (d: number) => Math.tan(d * rad)
function unsur(ms: number) {
  const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525, L = 280.46646 + T * (36000.76983 + .0003032 * T), M = 357.52911 + T * (35999.05029 - .0001537 * T), e = .016708634 - T * (.000042037 + .0000001267 * T)
  const C = sin(M) * (1.914602 - T * (.004817 + .000014 * T)) + sin(2 * M) * (.019993 - .000101 * T) + .000289 * sin(3 * M), Om = 125.04 - 1934.136 * T, lam = L + C - .00569 - .00478 * sin(Om), eps = 23.4392911 - .0130042 * T + .00256 * cos(Om)
  const y = tan(eps / 2) ** 2, eot = (4 / rad) * (y * sin(2 * L) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L) - .5 * y * y * sin(4 * L) - 1.25 * e * e * sin(2 * M))
  return { dek: Math.asin(sin(eps) * sin(lam)) / rad, eot }
}
/** Tinggi (tanpa pembiasan) dan arah matahari dari utara sejati. */
export function matahari(ms: number, lat: number, lon: number) {
  const { dek, eot } = unsur(ms), menit = (ms / 60000) % 1440, H = (menit + eot + 4 * lon) / 4 - 180
  return { tinggi: Math.asin(sin(lat) * sin(dek) + cos(lat) * cos(dek) * cos(H)) / rad, arah: (180 + Math.atan2(sin(H), cos(H) * sin(lat) - tan(dek) * cos(lat)) / rad + 360) % 360 }
}
/** Saat matahari mencapai ketinggian tertentu, sebelum (−1) atau sesudah (1) tengah hari. null: tidak terjadi di lintang itu. */
function saat(tengah: (ms: number) => number, awal: number, lat: number, alt: number | ((dek: number) => number), sisi: -1 | 1): number | null {
  let t = tengah(awal)
  for (let i = 0; i < 6; i++) {
    const { dek } = unsur(t), a = typeof alt === 'function' ? alt(dek) : alt, c = (sin(a) - sin(lat) * sin(dek)) / (cos(lat) * cos(dek))
    if (Math.abs(c) > 1) return null
    t = tengah(t) + (sisi * (Math.acos(c) / rad) / 15) * 36e5
  }
  return t
}
/** hari: "2026-12-25", zona: selisih jam dari UTC. Hasil dalam milidetik UTC. */
export function hariMatahari(hari: string, lat: number, lon: number, zona: number) {
  const nol = Date.parse(hari + 'T00:00:00Z') - zona * 36e5, siang = (ms: number) => nol + (12 + zona - lon / 15 - unsur(ms).eot / 60) * 36e5, awal = nol + 43_200_000
  const di = (alt: number | ((d: number) => number), sisi: -1 | 1) => saat(siang, awal, lat, alt, sisi)
  return { siang: siang(siang(awal)), di }
}

export const URUT_SALAT = ['imsak', 'subuh', 'terbit', 'dhuha', 'zuhur', 'asar', 'magrib', 'isya'] as const
export type Waktu = (typeof URUT_SALAT)[number]
export const NAMA_SALAT: Record<Waktu, string> = { imsak: 'Imsak', subuh: 'Subuh', terbit: 'Terbit', dhuha: 'Dhuha', zuhur: 'Zuhur', asar: 'Asar', magrib: 'Magrib', isya: 'Isya' }
export interface OpsiSalat { subuh?: number; isya?: number; /** Asar mazhab Hanafi memakai panjang bayangan 2. */ bayangan?: 1 | 2; tinggi?: number; koreksi?: Partial<Record<Waktu, number>> }
const M = 60_000
export function jadwalSalat(hari: string, lat: number, lon: number, zona: number, o: OpsiSalat = {}): Record<Waktu, number> | null {
  const { siang, di } = hariMatahari(hari, lat, lon, zona), ufuk = -(.8333 + .0293 * Math.sqrt(Math.max(0, o.tinggi ?? 0)))
  const s = di(-(o.subuh ?? 20), -1), tb = di(ufuk, -1), dh = di(4.5, -1), as = di(d => Math.atan(1 / ((o.bayangan ?? 1) + tan(Math.abs(lat - d)))) / rad, 1), mg = di(ufuk, 1), is = di(-(o.isya ?? 18), 1)
  if (s === null || tb === null || dh === null || as === null || mg === null || is === null) return null
  // Dibulatkan ke atas setelah ihtiyat. Zuhur dan Magrib 3 menit: paling cocok dengan jadwal terbitan (selisih paling besar 1 menit).
  const naik = (t: number, i: number, k: Waktu) => Math.ceil((t + i * M) / M) * M + (o.koreksi?.[k] ?? 0) * M, subuh = naik(s, 2, 'subuh')
  return { imsak: subuh - 10 * M, subuh, terbit: Math.floor((tb - 2 * M) / M) * M, dhuha: naik(dh, 2, 'dhuha'), zuhur: naik(siang, 3, 'zuhur'), asar: naik(as, 2, 'asar'), magrib: naik(mg, 3, 'magrib'), isya: naik(is, 2, 'isya') }
}

export interface Kota { nama: string; lat: number; lon: number; zona: 7 | 8 | 9 }
const K = (zona: 7 | 8 | 9, s: string): Kota[] => s.split(';').map(x => { const [nama, lat, lon] = x.split('|'); return { nama, lat: Number(lat), lon: Number(lon), zona } })
export const KOTA: Kota[] = [
  ...K(7, 'Jakarta|-6.17|106.82;Banda Aceh|5.55|95.32;Medan|3.59|98.67;Pematangsiantar|2.96|99.06;Padang|-0.95|100.35;Bukittinggi|-0.31|100.37;Pekanbaru|0.51|101.45;Batam|1.08|104.03;Tanjungpinang|0.92|104.45;Jambi|-1.61|103.61;Palembang|-2.98|104.76;Bengkulu|-3.8|102.27;Bandar Lampung|-5.43|105.26;Pangkalpinang|-2.13|106.11;Serang|-6.12|106.15;Tangerang|-6.18|106.63;Bekasi|-6.24|107.0;Depok|-6.4|106.82;Bogor|-6.6|106.8;Karawang|-6.3|107.3;Sukabumi|-6.92|106.93;Bandung|-6.92|107.61;Garut|-7.22|107.9;Tasikmalaya|-7.33|108.22;Cirebon|-6.71|108.56;Tegal|-6.87|109.13;Pekalongan|-6.89|109.68;Purwokerto|-7.42|109.23;Magelang|-7.47|110.22;Semarang|-6.99|110.42;Solo|-7.57|110.82;Yogyakarta|-7.8|110.36;Kudus|-6.8|110.84;Madiun|-7.63|111.52;Kediri|-7.82|112.02;Blitar|-8.1|112.16;Malang|-7.98|112.63;Surabaya|-7.25|112.75;Sidoarjo|-7.45|112.72;Gresik|-7.16|112.65;Pasuruan|-7.65|112.91;Probolinggo|-7.75|113.22;Jember|-8.17|113.7;Banyuwangi|-8.22|114.37;Pamekasan|-7.16|113.48;Pontianak|-0.03|109.33;Singkawang|0.91|108.99;Palangka Raya|-2.21|113.92;Sampit|-2.53|112.95'),
  ...K(8, 'Denpasar|-8.65|115.22;Mataram|-8.58|116.12;Bima|-8.46|118.73;Labuan Bajo|-8.49|119.88;Kupang|-10.18|123.6;Banjarmasin|-3.32|114.59;Balikpapan|-1.27|116.83;Samarinda|-0.5|117.15;Bontang|0.13|117.5;Tarakan|3.31|117.59;Makassar|-5.14|119.43;Parepare|-4.01|119.63;Palopo|-2.99|120.2;Mamuju|-2.68|118.89;Kendari|-3.99|122.51;Palu|-0.9|119.87;Gorontalo|0.54|123.06;Manado|1.48|124.84'),
  ...K(9, 'Ambon|-3.7|128.18;Ternate|0.79|127.38;Sorong|-0.88|131.26;Manokwari|-0.86|134.06;Timika|-4.55|136.89;Jayapura|-2.53|140.72;Merauke|-8.49|140.4'),
]
export const jamZona = (ms: number, zona: number) => new Date(ms + zona * 36e5).toISOString().slice(11, 16).replace(':', '.')
export const hariZona = (ms: number, zona: number) => new Date(ms + zona * 36e5).toISOString().slice(0, 10)
