// Uji alat yang memakai perangkat keras HP. GPS, gerak, dan kompas dipalsukan; kamera dan mikrofon memakai berkas uji.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import { BAHAN } from './bahan.mjs'

/** Dijalankan sebelum halaman dimuat. window.gps([[lat, lon, detikSejakMulai, laju?]...]) mengirim titik; titik terakhir juga jadi jawaban untuk permintaan lokasi berikutnya. */
export const PALSU = () => {
  const dengar = new Map(); let n = 0, kini = { lat: -6.2, lon: 106.8, t: 0, v: null }
  const p = x => ({ timestamp: Date.now() + x.t * 1000, coords: { latitude: x.lat, longitude: x.lon, accuracy: 4, altitude: null, altitudeAccuracy: null, heading: null, speed: x.v ?? null } })
  const g = { watchPosition(f) { const id = ++n; dengar.set(id, f); setTimeout(() => dengar.get(id)?.(p(kini)), 30); const j = setInterval(() => dengar.has(id) ? window.diam || dengar.get(id)(p(kini)) : clearInterval(j), 300); return id }, clearWatch(id) { dengar.delete(id) }, getCurrentPosition(f) { setTimeout(() => f(p(kini)), 30) } }
  Object.defineProperty(navigator, 'geolocation', { value: g, configurable: true })
  window.gps = l => { window.diam = true; for (const [lat, lon, t, v] of l) { kini = { lat, lon, t, v }; for (const f of [...dengar.values()]) f(p(kini)) } }
  let gr = null; window.gravitasi = (x, y, z) => { clearInterval(gr); gr = setInterval(() => { const e = new Event('devicemotion'); e.accelerationIncludingGravity = { x, y, z }; dispatchEvent(e) }, 20) }
  let km = null; window.kompas = (alpha, beta = 0, gamma = 0) => { clearInterval(km); km = setInterval(() => { for (const n of ['deviceorientationabsolute', 'deviceorientation']) { const e = new Event(n); Object.assign(e, { alpha, beta, gamma }); Object.defineProperty(e, 'absolute', { value: true }); dispatchEvent(e) } }, 20) }
}
const buka = (p, m, f, a) => p.evaluate(([m, f, a]) => new Promise((ok, no) => { const r = indexedDB.open('laci'); r.onerror = no; r.onsuccess = () => { const t = r.result.transaction('kv', m), s = t.objectStore('kv'); let h; if (f === 'baca') { const q = s.get(a); q.onsuccess = () => { h = q.result } } else for (const [k, v] of Object.entries(a)) s.put(v, k); t.oncomplete = () => { r.result.close(); ok(h) } } }), [m, f, a])
const db = (p, k) => buka(p, 'readonly', 'baca', k), tanam = async (p, isi, url) => { await p.goto(url); await p.waitForTimeout(300); await buka(p, 'readwrite', 'tulis', isi); await p.reload(); await p.waitForTimeout(300) }
const M = 1 / 111_195, angka = s => Number(s.replace(/[^\d,-]/g, '').replace(',', '.'))
const pilihJakarta = async h => { await h.ada('Kamu sedang di mana?'); await h.klik('Pilih tempat'); await h.klik(/^Jakarta/) }
export default ({ cek, sama, teksPdf }) => ({
  // ---------- Lapangan
  async bukti(h) {
    const p = h.p; await h.klik('Proyek baru'); await p.locator('dialog input').fill('Gudang Cakung'); await h.kirim(); await p.getByLabel('Keterangan').fill('Retak di kolm'); await p.getByLabel('Tahap').selectOption('Sebelum'); await p.waitForTimeout(1200); await h.klik('Jepret'); await h.klik('1 foto'); await p.locator('.galeri img').first().waitFor(); const src = () => p.locator('.galeri img').first().getAttribute('src'), lama = await src(); await h.klik('Lihat foto 1'); await h.klik('Betulkan keterangan'); await p.locator('dialog[open]').last().getByLabel('Keterangan').fill('Retak di kolom'); await p.locator('dialog[open]').last().getByRole('button', { name: 'Simpan' }).click(); await p.waitForFunction(l => { const s = document.querySelector('.galeri img')?.src; return s && s !== l }, lama); await p.keyboard.press('Escape')
    await h.klik('Ubah atau hapus proyek'); await h.isi('Nama proyek', 'Gudang Cakung 2'); await h.kirim(); await h.ada('Gudang Cakung 2 (1)').catch(() => {}); sama(await p.getByLabel('Proyek', { exact: true }).inputValue(), 'Gudang Cakung 2')
    await h.klik('Laporan PDF'); const { buf } = await h.unduh(), t = (await teksPdf(buf)).join(' '); cek(/Gudang Cakung/i.test(t) && t.includes('Retak di kolom') && /-6[.,]2/.test(t), t.slice(0, 400))
    await h.klik(/^Semua foto/); await p.waitForFunction(() => /zip/i.test(document.querySelector('[data-testid=hasil]')?.textContent ?? '')); const z = unzipSync((await h.unduh()).buf), n = Object.keys(z); cek(n.some(x => x.endsWith('.jpg')) && n.some(x => x.endsWith('.csv')) && n.some(x => x.endsWith('.kml')), n.join()); cek(/[0-9a-f]{64}/.test(Buffer.from(z[n.find(x => x.endsWith('.csv'))]).toString()), 'Tanpa kode SHA-256')
  },
  async ceklis(h) {
    const p = h.p; await p.locator('main button').filter({ hasText: /Serah terima/i }).first().click(); await h.isi('Judul', 'Kos Melati 3'); const ok = p.getByRole('radio', { name: /^(Baik|Ya|OK|Sesuai)$/ }); const n = await ok.count(); cek(n > 3, 'Butir cuma ' + n); for (let i = 0; i < n; i++) await ok.nth(i).click()
    await h.klik('Buat PDF'); if (await p.locator('dialog[open]').count()) await p.locator('dialog[open] button').last().click(); const t = (await teksPdf((await h.unduh()).buf)).join(' '); cek(t.includes('Kos Melati 3'), t.slice(0, 300)); await p.reload(); await h.ada(/Serah terima/i); await p.waitForTimeout(500); if (await p.getByLabel('Judul').count()) sama(await h.kolom('Judul').inputValue(), 'Kos Melati 3'); else await h.ada('Kos Melati 3')
  },
  async kunjungan(h) {
    const p = h.p; await h.klik('Tambah tujuan'); await h.opsi('Antar barang'); await h.isi('Nama pelanggan', 'Toko Sinar'); await h.isi('Barang yang diantar', '3 dus mi instan'); await h.isi('Uang yang harus ditagih', '250000'); await h.kirim(); await p.locator('.daftar .utama-b').first().click().catch(() => {}); await h.klik('Saya sudah sampai'); await h.isi('Nama penerima', 'Bu Ani'); await h.opsi('Diterima'); await h.klik('Selesai, saya pergi'); if (await p.locator('dialog[open] button').count()) await p.locator('dialog[open] button').last().click()
    await h.klik(/PDF/); const t = (await teksPdf((await h.unduh()).buf)).join(' '); cek(/TANDA TERIMA/i.test(t) && t.includes('Toko Sinar') && t.includes('Bu Ani') && t.includes('250.000'), t.slice(0, 500))
  },
  async stok(h) {
    const p = h.p; await h.klik('Barang baru'); await h.isi('Nama barang', 'Lampu LED 9W'); await h.isi('Barcode atau kode', '8991234567890'); await h.isi('Harga jual', '25000'); await h.isi('Harga modal', '18000'); await h.isi('Stok sekarang', '10'); await h.isi('Ingatkan kalau sisa', '4'); await h.kirim(); await h.klik(/^Lampu LED/); await h.isi('Jumlah', '7'); await h.klik('Keluar'); await p.keyboard.press('Escape'); await h.ada(/^3\b/)
    await h.opsi('Menipis 1'); await h.ada('Lampu LED 9W'); await h.klik('Ekspor CSV'); const { buf } = await h.unduh(); cek(/Lampu LED 9W/.test(buf) && /8991234567890/.test(buf), buf.toString().slice(0, 300)); await p.goto(h.url + '#/hari'); await h.ada('Stok menipis')
  },
  async kasir(h) {
    const p = h.p; await h.buka('stok'); await h.klik('Barang baru'); await h.isi('Nama barang', 'Kopi Susu'); await h.isi('Harga jual', '18000'); await h.isi('Harga modal', '9000'); await h.isi('Stok sekarang', '5'); await h.kirim(); await h.ada('Kopi Susu'); await h.buka('kasir')
    await h.klik(/^Tambah Kopi Susu/); await h.klik(/^Tambah Kopi Susu/); await h.klik('Bayar'); await h.isi('Uang diterima', '50000'); sama(angka(await h.teks('kembali')), 14000, 'kembalian'); await p.locator('dialog[open]').getByRole('button', { name: 'Selesai', exact: true }).click()
    const s = await h.teks('struk'); cek(s.includes('Kopi Susu') && s.includes('36.000') && s.includes('14.000'), s); await h.klik('Transaksi berikutnya'); await h.opsi('Laporan'); await h.ada('Rp36.000'); await h.ada('Rp18.000'); await h.buka('stok'); await h.ada(/^3\b/)
  },
  async perjalanan(h) {
    const p = h.p; await h.klik('Mulai perjalanan'); await h.p.getByTestId('km').waitFor(); await p.evaluate(m => window.gps(Array.from({ length: 101 }, (_, i) => [-6.2 + i * 100 * m, 106.8, i * 8, 12.5])), M); await p.waitForFunction(() => /^10,0/.test(document.querySelector('[data-testid=km]').innerText.trim())); await h.klik('Selesai')
    await h.isi('Dari', 'Kantor'); await h.isi('Ke', 'Gudang'); await h.isi('Tol', '15000'); await h.kirim(); await h.isi('Tarif per kilometer', '3000'); await h.klik('Laporan PDF'); const t = (await teksPdf((await h.unduh()).buf)).join(' '); cek(t.includes('Gudang') && /4[45]\.\d{3}|45\.000/.test(t), t)
  },
  async reimburse(h) {
    const p = h.p, buffer = Buffer.from(await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 900; c.height = 1100; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 1100); x.fillStyle = '#111'; x.font = '44px monospace'; ['SPBU PERTAMINA 34.12345', 'Jl. Raya Bogor KM 20', '', 'PERTALITE', '10,00 L x 10.000', '', 'TOTAL        Rp 100.000', 'TUNAI        Rp 150.000', 'KEMBALI       Rp 50.000'].forEach((s, i) => x.fillText(s, 60, 120 + i * 90)); return [...new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer())] }))
    await h.id('berkas').first().setInputFiles({ name: 'struk.png', mimeType: 'image/png', buffer }); await h.kolom('Total').waitFor({ timeout: 60_000 }); sama(await h.kolom('Total').inputValue(), '100.000', 'total struk'); await h.isi('Keperluan', 'Antar barang'); await h.kirim(); await h.klik('Laporan PDF dengan foto struk'); const t = (await teksPdf((await h.unduh()).buf)).join(' '); cek(t.includes('100.000') && t.includes('Antar barang'), t.slice(0, 400))
  },
  async 'jam-kerja'(h) {
    const p = h.p; await h.klik('Aturan dan upah'); await h.isi('Gaji pokok dan tunjangan tetap', '5190000'); await p.locator('dialog[open]').getByRole('button', { name: 'Selesai', exact: true }).click()
    await p.locator('main').getByRole('button', { name: /Isi manual|Tambah|susulan/i }).first().click(); await p.getByLabel('Hari libur').uncheck(); await h.isi('Masuk', '08:00'); await h.isi('Pulang', '19:00'); await h.kirim(); await h.ada(/105\.000/)
    await h.klik(/^Masuk/); await h.t(/^Pulang/).waitFor(); await p.goto(h.url + '#/hari'); await h.ada('Sedang bekerja')
  },
  // ---------- Ukur
  async waterpas(h) {
    const p = h.p; await p.evaluate(() => window.gravitasi(0, 0, 9.81)); await p.locator('[data-testid=waterpas][data-rata=true]').waitFor(); await p.evaluate(() => window.gravitasi(9.81 * Math.sin(5 * Math.PI / 180), 0, 9.81 * Math.cos(5 * Math.PI / 180))); await h.ada('5,0°')
    await h.klik('Kalibrasi'); await h.klik('Mulai'); await h.ada(/2 dari 2/); await p.evaluate(() => window.gravitasi(-9.81 * Math.sin(3 * Math.PI / 180), 0, 9.81 * Math.cos(3 * Math.PI / 180))); await p.waitForTimeout(900); await h.klik('Sudah diputar'); await h.ada(/Sudah dikalibrasi/); await h.ada('4,0°')
    await h.opsi('Tinggi benda'); const s = d => p.evaluate(d => window.gravitasi(0, 9.81 * Math.cos(d * Math.PI / 180), -9.81 * Math.sin(d * Math.PI / 180)), d); await s(45); await p.waitForTimeout(900); await h.klik('Kunci puncak'); await s(-8.53); await p.waitForTimeout(900); await h.klik('Kunci kaki'); const t = angka((await h.teks('tinggi')).split('m')[0]); cek(Math.abs(t - 11.5) < .3, 'Tinggi ' + t)
  },
  async 'ukur-foto'(h) {
    const p = h.p, buffer = Buffer.from(await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#ddd'; x.fillRect(0, 0, 1200, 900); x.fillStyle = '#27c'; x.fillRect(420, 360, 360, 162); return [...new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer())] }))
    // Acuan bawaan ada di 35–65% lebar dan 40–58% tinggi: tepat 360 × 162 piksel. Garis pertama 30–70% lebar, jadi 480/360 × lebar acuan.
    await h.id('berkas').first().setInputFiles({ name: 'meja.png', mimeType: 'image/png', buffer }); await h.klik('Lanjut mengukur'); const t = await h.teks('ukuran'); cek(/^11,4 ±/.test(t), t); await h.klik('Simpan foto berukuran'); sama((await h.gambar((await h.unduh()).buf)).w, 1200)
  },
  async 'ukur-lahan'(h) {
    const p = h.p; await h.klik('Jalan mengelilingi batas'); await h.t('Selesai').waitFor(); await p.evaluate(m => { const l = [], c = 1 / Math.cos(-6.2 * Math.PI / 180), s = [[0, 0], [100, 0], [100, 50], [0, 50], [0, 0]]; let t = 1; for (let i = 0; i < 4; i++) for (let k = 0; k < 20; k++) { const f = k / 20; l.push([-6.2 + (s[i][1] + (s[i + 1][1] - s[i][1]) * f) * m, 106.8 + (s[i][0] + (s[i + 1][0] - s[i][0]) * f) * m * c, t += 4, 1.2]) } l.push([-6.2, 106.8, t + 4, 1.2]); window.gps(l) }, M)
    await h.klik('Selesai'); const L = angka(await h.teks('luas')); cek(Math.abs(L - 5000) < 160, 'Luas ' + L); await h.klik('PDF'); cek((await teksPdf((await h.unduh()).buf)).join(' ').includes('BPN'), 'Tanpa penafian'); await h.klik('KML dan CSV')
  },
  async bising(h) { await h.t(/Mulai|Ukur|Nyalakan/).first().click(); await h.p.waitForFunction(() => { const n = parseInt(document.querySelector('[data-testid=desibel]')?.innerText); return n > 20 && n < 130 }); await h.p.waitForTimeout(1500); await h.klik(/Berhenti|Hentikan/) },
  async matahari(h) { await pilihJakarta(h); await h.p.getByTestId('terbit').waitFor(); const [j, m] = (await h.teks('terbit')).match(/(\d+)\.(\d+)/).slice(1).map(Number); cek(j * 60 + m > 315 && j * 60 + m < 375, 'Terbit Jakarta ' + j + '.' + m) },
  async spido(h) { await h.klik(/Mulai|Nyalakan/); await h.p.waitForTimeout(400); await h.p.evaluate(m => window.gps(Array.from({ length: 10 }, (_, i) => [-6.2 + i * 15 * m, 106.8, i, 15])), M); await h.p.waitForFunction(() => /5[34]/.test(document.querySelector('[data-testid=laju]').innerText)); await h.klik(/Balik|HUD|kaca/i).catch(() => {}); },
  async 'hitung-foto'(h) {
    const p = h.p, buffer = Buffer.from(await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1000; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#333'; x.fillRect(0, 0, 1000, 800); x.fillStyle = '#e8d8b0'; for (let i = 0; i < 20; i++) { x.beginPath(); x.arc(120 + (i % 5) * 190, 110 + Math.floor(i / 5) * 190, 55, 0, 7); x.fill() } return [...new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer())] }))
    await h.id('berkas').first().setInputFiles({ name: 'pipa.png', mimeType: 'image/png', buffer }); const f = p.getByTestId('foto-titik'); await f.waitFor(); const r = await f.boundingBox(); await p.waitForTimeout(400); await f.click({ position: { x: r.width * .12, y: r.height * 110 / 800 } }); await h.ada(/1/); await h.klik(/^Cari dari 1 contoh/); await p.waitForFunction(() => /\b20\b/.test(document.querySelector('[data-testid=jumlah]').innerText), null, { timeout: 20_000 }); await h.klik('Simpan bukti hitungan'); await h.unduh()
  },
  async 'kaca-pembesar'(h) { await h.p.getByTestId('kamera').waitFor(); await h.p.waitForTimeout(1000); await h.klik(/Bekukan|Tahan/); await h.klik('Simpan'); cek((await h.gambar((await h.unduh()).buf)).w > 200, 'Gambar kosong') },
  // ---------- Diri
  async salat(h) {
    const p = h.p; await pilihJakarta(h); const t = await h.teks('jadwal'); for (const s of ['Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya']) cek(t.includes(s), 'Tanpa ' + s); const z = t.match(/Zuhur\s+(\d+)\.(\d+)/); cek(z && Math.abs(z[1] * 60 + +z[2] - 712) < 20, 'Zuhur Jakarta ' + z?.[0])
    await h.klik('Jadwal sebulan (PDF)'); cek((await teksPdf((await h.unduh()).buf)).join(' ').includes('Imsak'), 'PDF kosong'); await h.opsi('Arah kiblat'); await p.evaluate(() => window.kompas(360 - 294.5)); await h.klik(/kompas/i).catch(() => {}); await p.getByTestId('kiblat').waitFor(); await p.waitForFunction(() => Math.abs(Number(document.querySelector('[data-testid=kiblat]').dataset.beda)) < 3)
  },
  async lari(h) {
    const p = h.p; await h.klik('Mulai'); await p.getByTestId('jarak').waitFor(); await p.evaluate(m => window.gps(Array.from({ length: 211 }, (_, i) => [-6.2 + i * 10 * m, 106.8 + Math.sin(i / 20) * .0004, 1 + i * 3, 3.4])), M); await p.waitForFunction(() => /^2,[12]/.test(document.querySelector('[data-testid=jarak]').innerText)); await p.goto(h.url + '#/laci'); await h.klik(/Lari & sepeda.*km/); await h.klik('Kunci sentuhan'); await h.klik('Tahan untuk membuka'); await p.locator('.kunci-layar').waitFor(); await h.tahan('Tahan untuk membuka'); await h.klik('Tahan untuk selesai'); await p.getByTestId('jarak').waitFor(); await h.tahan('Tahan untuk selesai'); await h.ada('Tiap kilometer')
    await h.klik('GPX'); const { buf } = await h.unduh(); cek((buf.toString().match(/<trkpt/g) ?? []).length > 100, 'GPX kosong'); await h.klik('Gambar untuk dibagikan'); await p.waitForFunction(() => /png/.test(document.querySelector('[data-testid=hasil]')?.textContent ?? '')); sama((await h.gambar((await h.unduh()).buf)).w, 1080)
  },
  async detak(h) {
    // Kamera palsu: layar merah yang terang redup 72 kali semenit.
    await h.p.addInitScript(() => { navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const x = c.getContext('2d'), l = () => { const f = performance.now() / 1000 * 1.2 * 2 * Math.PI; x.fillStyle = `rgb(${190 + 5 * Math.sin(f) + 1.5 * Math.sin(2 * f)} ${30 + 2 * Math.sin(f)} 20)`; x.fillRect(0, 0, 320, 240) }; setInterval(l, 25); l(); return c.captureStream(30) } }); await h.p.reload()
    await h.klik('Ukur dengan jari'); await h.ada(/baru saja/, 60_000); const n = parseInt(await h.p.locator('.nilai-besar').first().innerText()); cek(Math.abs(n - 72) <= 3, 'Detak ' + n)
  },
  async dengkur(h) {
    const p = h.p; await h.opsi('Langsung'); await h.klik('Mulai tidur'); await p.locator('.malam').waitFor(); await p.waitForTimeout(500); await p.locator('.malam').click(); await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 70_000 }); await p.waitForTimeout(300); await h.klik('Sudah bangun'); await h.ada('Mendengkur'); await h.t('Kembali').last().click(); await h.ada('Riwayat')
  },
  // ---------- Suara & video
  async rekam(h) { const p = h.p; await h.klik('Rekam'); await p.getByTestId('lama').waitFor(); await p.waitForTimeout(1500); await h.klik('Tandai'); await p.goto(h.url + '#/hari'); await h.klik(/Merekam suara/); await p.waitForTimeout(800); await h.klik('Selesai'); await h.ada('Penanda'); await p.getByLabel('Nama rekaman').fill('Rapat RT'); await h.klik('Simpan atau bagikan'); const f = await h.unduh(); cek(f.nama.startsWith('Rapat RT') && f.buf.length > 5000, f.nama + f.buf.length); await p.reload(); await h.ada('Rapat RT') },
  async 'selang-waktu'(h) { const p = h.p; await h.klik('Stop motion baru'); await p.getByTestId('kamera').waitFor(); await p.waitForTimeout(1200); for (let i = 1; i < 5; i++) { await h.klik('Jepret'); await h.ada(new RegExp(`^${i} foto,`)) } await h.klik('Susun'); await h.klik('Jadikan video'); const { buf } = await h.unduh(); cek(buf.length > 3000, 'Video kosong'); await h.klik('Semua film'); await h.klik('Time-lapse baru'); await p.locator('main input[type=range]').first().fill('1'); await p.waitForTimeout(800); await h.klik('Mulai'); await h.ada(/^3 foto,/); await h.klik('Berhenti'); await h.ada(/foto jadi/) },
  // ---------- Pembaruan
  async '_media-ikut-cadangan'(h) {
    const p = h.p; await h.buka('rekam'); await h.klik('Rekam'); await p.waitForTimeout(1200); await h.klik('Selesai'); await h.ada('Penanda'); await p.goto(h.url + '#/atur'); await h.klik('Buat cadangan'); await p.locator('dialog input').fill('cadangan1'); await h.kirim(); const { buf } = await h.unduh(); cek(buf.length > 5000, 'Media tidak ikut: ' + buf.length)
    await h.klik('Hapus semua data'); await h.klik('Hapus semuanya'); await h.ada('Semua data dihapus'); await p.getByTestId('pulihkan').setInputFiles({ name: 'c.laci', mimeType: '', buffer: buf }); await p.locator('dialog input').fill('cadangan1'); await h.kirim(); await h.klik('Ganti'); await h.ada('Data dipulihkan'); await h.buka('rekam'); await p.locator('.daftar .utama-b').first().click(); await h.klik('Simpan atau bagikan'); cek((await h.unduh()).buf.length > 5000, 'Rekaman tidak kembali')
  },
  async '_terima-dari-bagikan'(h) {
    const p = h.p; await p.goto(h.url + '#/atur'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller)
    await p.evaluate(s => { const f = document.createElement('form'); f.method = 'POST'; f.enctype = 'multipart/form-data'; f.action = './bagikan'; const i = document.createElement('input'); i.type = 'file'; i.name = 'berkas'; const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(s), c => c.charCodeAt(0))], 'foto dari WA.jpg', { type: 'image/jpeg' })); i.files = d.files; f.append(i); document.body.append(f); f.submit() }, readFileSync(join(BAHAN, 'foto.jpg')).toString('base64'))
    await h.ada(/foto dari WA/); await p.locator('dialog[open]').getByRole('button', { name: /^Kompres foto/ }).click(); await h.klik('Kompres foto'); await h.unduh(); cek(!p.url().includes('?bagikan'), p.url())
  },
  async '_rute-pulih-setelah-ditutup'(h) {
    const p = h.p; await h.buka('lari'); await h.klik('Mulai'); await p.getByTestId('jarak').waitFor(); await p.evaluate(m => window.gps(Array.from({ length: 101 }, (_, i) => [-6.2 + i * 10 * m, 106.8, 1 + i * 3, 3.4])), M); await p.waitForTimeout(5600); await p.evaluate(m => window.gps([[-6.2 + 1010 * m, 106.8, 310, 3.4]]), M); await p.waitForTimeout(500); await p.reload(); await h.ada(/sempat tertutup/); cek(/^1,0/.test(await h.teks('jarak')), await h.teks('jarak')); await h.tahan('Tahan untuk selesai'); await h.ada('Tiap kilometer')
  },
  async '_struk-lalu-dibatalkan'(h) {
    const p = h.p; await h.buka('kasir'); await h.klik('Harga bebas'); await h.isi('Nama', 'Fotokopi'); await h.isi('Harga', '5000'); await h.kirim(); await h.klik('Bayar'); await p.locator('dialog[open]').getByRole('radio', { name: 'Kasbon' }).click(); cek(await p.locator('dialog[open]').getByRole('button', { name: 'Selesai', exact: true }).isDisabled(), 'Kasbon tanpa nama diterima'); await h.isi('Nama yang berutang', 'Pak Joko'); await p.locator('dialog[open]').getByRole('button', { name: 'Selesai', exact: true }).click(); await p.getByTestId('struk').waitFor(); await h.klik('Transaksi berikutnya'); await h.opsi(/^Kasbon/); await h.ada('Pak Joko')
    await h.klik('Tambah utang lama'); await h.isi('Nama', 'pak  joko'); await h.isi('Jumlah', '20000'); await h.klik('Catat'); await h.ada('Rp25.000'); sama(await p.locator('.daftar li').count(), 1, 'satu orang satu utang'); await h.klik(/^Pak Joko/); await h.ada('Utang lama'); await h.ada('Fotokopi'); await h.klik('Terima pembayaran'); await h.isi('Jumlah', '10000'); await h.klik('Catat'); await h.ada('Rp15.000')
  },
  // ---------- Kehilangan data dan salah hitung yang pernah ditemukan peninjau
  async '_kasir-barang-timbangan'(h) {
    const p = h.p, b = (id, nama) => ({ id, nama, kode: '', jual: 10000, modal: 8000, stok: 10, min: 0, satuan: 'kg', kat: '', lokasi: '' }); await tanam(p, { 'toko-barang': [b('a', 'Beras'), b('b', 'Gula')] }, h.url); await h.buka('kasir'); await h.klik(/^Tambah Beras/); await h.klik(/^Tambah Gula/); await p.locator('.bar-kasir button').first().click()
    const x = p.getByLabel('Jumlah Beras'); await x.click(); await x.press('ControlOrMeta+A'); await p.keyboard.type('0,5', { delay: 30 }); await p.waitForTimeout(200); sama((await db(p, 'toko-keranjang')).map(q => q.n), [.5, 1]); await h.isi('Diskon', '4000'); await h.klik('Buang Beras'); await h.klik('Buang Gula'); await p.keyboard.press('Escape'); await h.klik(/^Tambah Gula/); await p.locator('.bar-kasir').getByText('Rp10.000').waitFor()
  },
  async '_opname-lalu-terjual'(h) {
    const p = h.p; await tanam(p, { 'toko-barang': [{ id: 'a', nama: 'Gula', kode: '', jual: 10000, modal: 8000, stok: 10, min: 0, satuan: 'kg', kat: '', lokasi: '' }], 'toko-opname': {} }, h.url); await h.buka('stok'); const x = p.getByLabel('Jumlah fisik Gula'); await x.click(); await p.keyboard.type('9,5', { delay: 30 }); await p.waitForTimeout(200); sama((await db(p, 'toko-opname')).a.n, 9.5)
    await h.buka('kasir'); await h.klik(/^Tambah Gula/); await h.klik('Bayar'); await p.locator('dialog[open]').getByRole('button', { name: 'Selesai', exact: true }).click(); await h.klik('Transaksi berikutnya'); await h.buka('stok'); await h.klik('Selesai menghitung'); await h.klik('Sesuaikan'); await p.waitForTimeout(300); sama((await db(p, 'toko-barang'))[0].stok, 8.5)
  },
  async '_perjalanan-dan-struk-tidak-hilang'(h) {
    const p = h.p; await h.buka('perjalanan'); await h.klik('Mulai perjalanan'); await p.getByTestId('km').waitFor(); await p.evaluate(m => window.gps(Array.from({ length: 21 }, (_, i) => [-6.2 + i * 100 * m, 106.8, i * 8, 12.5])), M); await p.waitForTimeout(300); await h.klik('Selesai'); await h.kolom('Dari').waitFor(); await p.waitForTimeout(200); await p.reload(); await h.ada(/2 km/)
    await h.buka('reimburse'); await h.klik('Foto struk'); await p.waitForTimeout(1500); await p.getByRole('button', { name: 'Jepret' }).click(); await h.t('Selesai, 1 foto').waitFor(); await p.reload(); await p.waitForTimeout(500); sama((await db(p, 'klaim')).length, 1); await h.ada('Isi total'); await h.klik('Isi tanpa struk'); await h.isi('Total', '15000'); await h.isi('Keperluan', 'Ojek ke klien'); await h.kirim(); await h.klik('Laporan PDF dengan foto struk'); await h.ada('1 struk belum kamu periksa'); await h.klik('Tetap buat'); const t = (await teksPdf((await h.unduh()).buf)).join(' '); cek(t.includes('Tanpa struk') && t.includes('Disetujui oleh') && t.includes('15.000'), t.slice(0, 400)); await p.goto(h.url + '#/hari'); await h.ada('Belum diajukan ke kantor')
    await h.buka('perjalanan'); await h.klik('Isi BBM'); await h.isi('Liter', '10'); await h.isi('Total bayar', '100000'); await h.kirim(); await h.opsi('Sesuai nota BBM'); await h.klik('Laporan PDF'); const b = (await teksPdf((await h.unduh()).buf)).join(' '); cek(/BBM sesuai nota\s+Rp100\.000/.test(b) && /Total penggantian\s+Rp100\.000/.test(b), b.slice(0, 600))
  },
  async '_tidur-ditinggal-tetap-tersimpan'(h) {
    const p = h.p; await h.buka('dengkur'); await h.opsi('Langsung'); await h.klik('Mulai tidur'); await p.locator('.malam').waitFor(); await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 70_000 }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = '#/hari' }); await h.ada(/dihentikan dan disimpan/); await h.buka('dengkur'); await h.ada('Riwayat')
  },
  async '_ditolak-berarti-tidak-ada-uang'(h) {
    const p = h.p, k = { jns: 'antar', alamat: '', uraian: '', cod: 250000, foto: [], penerima: '', masuk: Date.now() - 6e5, keluar: Date.now() }; await tanam(p, { kunjungan: [{ ...k, id: 'a', nama: 'Toko A', hari: '2026-01-02', status: 'Ditolak' }, { ...k, id: 'b', nama: 'Toko B', hari: '2026-01-02', status: 'Diterima' }] }, h.url); await h.buka('kunjungan'); await h.ada('Rp250.000'); await h.opsi(/^Riwayat/); await h.klik(/^Toko A/); await h.klik('Tanda terima PDF'); const t = (await teksPdf((await h.unduh()).buf)).join(' '); cek(/Uang diterima\s+Rp0/.test(t), t)
  },
  async '_foto-selamat-kalau-catatan-gagal-dibaca'(h) {
    const p = h.p; await p.goto(h.url); await p.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open('laci-media'); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = no; r.onsuccess = () => { const t = r.result.transaction('f', 'readwrite'); t.objectStore('f').put(new Blob(['x']), 'm:' + (Date.now() - 3 * 864e5).toString(36) + 'abcde'); t.oncomplete = () => { r.result.close(); ok() } } }))
    const ada = () => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('laci-media'); r.onsuccess = () => { const q = r.result.transaction('f').objectStore('f').count(); q.onsuccess = () => { r.result.close(); ok(q.result) } } }))
    await p.addInitScript(() => { if (sessionStorage.sehat) return; for (const n of ['getAll', 'openCursor']) { const f = IDBObjectStore.prototype[n]; IDBObjectStore.prototype[n] = function (...a) { if (this.name === 'kv') throw new DOMException('Failed to read large IndexedDB value', 'DataError'); return f.apply(this, a) } } })
    await p.reload(); await h.ada(/gagal dibaca/); await p.waitForTimeout(9500); sama(await ada(), 1, 'media saat gagal baca'); await p.evaluate(() => { sessionStorage.sehat = 1 }); await p.reload(); await p.waitForTimeout(9500); sama(await ada(), 0, 'media yatim saat sehat')
  },
  async '_kirim-csv-ke-stok'(h) {
    const p = h.p; await p.goto(h.url + '#/atur'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller)
    await p.evaluate(() => { const f = document.createElement('form'); f.method = 'POST'; f.enctype = 'multipart/form-data'; f.action = './bagikan'; const i = document.createElement('input'); i.type = 'file'; i.name = 'berkas'; const d = new DataTransfer(); d.items.add(new File(['Nama;Harga jual;Stok\nGula;15000;7'], 'daftar.csv', { type: 'text/csv' })); i.files = d.files; f.append(i); document.body.append(f); f.submit() })
    await h.ada('Berkas diterima'); await h.klik(/^Stok barang/); await h.ada('Gula'); await h.ada(/^7 pcs/)
  },
  async '_hari-ini-tidak-kosong'(h) {
    const p = h.p; await tanam(p, { 'toko-barang': [{ id: 'a', nama: 'Cukur', kode: '', jual: 20000, modal: 0, stok: 0, min: 0, satuan: 'pcs', kat: '', lokasi: '', tanpaStok: true }] }, h.url); await p.goto(h.url + '#/hari'); await h.ada('Halaman ini terisi sendiri'); await p.goto(h.url + '#/alat/kasir'); await h.klik(/^Tambah Cukur/); await h.klik('Bayar'); await p.locator('dialog[open]').getByRole('button', { name: 'Selesai', exact: true }).click(); await h.klik('Transaksi berikutnya'); await h.opsi('Laporan'); await h.ada(/1 barang belum ada harga modalnya/); await p.goto(h.url + '#/hari'); await h.ada('Penjualan hari ini')
  },
})
