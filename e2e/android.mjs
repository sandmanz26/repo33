// Uji bagian native di emulator atau HP Android yang tersambung lewat adb. Aplikasinya harus sudah terpasang (build debug).
//   node e2e/android.mjs
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { BAHAN, buatBahan } from './bahan.mjs'

const { _android, chromium } = createRequire(import.meta.url)('playwright'), PKG = 'id.laci.app', OUT = join(import.meta.dirname, 'out/android'); mkdirSync(OUT, { recursive: true })
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26 }), sh = c => adb('shell', c), tunggu = ms => new Promise(r => setTimeout(r, ms))
const cek = (ok, m) => { if (!ok) throw new Error(m) }
for (const i of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'RECORD_AUDIO', 'CAMERA', 'POST_NOTIFICATIONS']) try { sh(`pm grant ${PKG} android.permission.${i}`) } catch (e) { console.log('izin dilewati:', i, String(e.message).split('\n')[0]) }
sh('settings put global stay_on_while_plugged_in 0'); sh('svc power stayon false')
const [hp] = await _android.devices(); cek(hp, 'Tidak ada perangkat'); hp.setDefaultTimeout(60_000)
let p; const buka = async (...a) => { sh(`am start ${a.join(' ') || `-n ${PKG}/.MainActivity`}`); const w = await hp.webView({ pkg: PKG }); p = await w.page(); p.setDefaultTimeout(20_000); return p }
const ke = r => p.evaluate(r => { location.hash = '#/' + r }, r), klik = (n, exact = true) => p.getByRole('button', { name: n, exact }).first().click(), nyala = () => { sh('input keyevent KEYCODE_WAKEUP'); sh('wm dismiss-keyguard') }
const Hp = (m, o = {}) => p.evaluate(([m, o]) => window.Capacitor.Plugins.Hp[m](o), [m, o])

const UJI = {
  async 'aplikasi terbuka dan 94 alat ada'() { await p.getByText('94 alat, tanpa langganan').waitFor(); const i = await Hp('info'); console.log('  sensor:', JSON.stringify(i), 'WebView', (await p.evaluate(() => navigator.userAgent)).match(/Chrome\/\d+/)?.[0]) },
  async 'semua alat bisa dibuka tanpa galat'() { const g = []; p.on('pageerror', e => g.push(e.message)); await p.getByLabel('Cari alat').waitFor(); const ids = await p.evaluate(async () => { const o = []; for (const b of document.querySelectorAll('.panel')) { b.click(); await new Promise(r => setTimeout(r, 120)); o.push(...[...document.querySelectorAll('.rak .petak')].map(x => x.textContent)) } return o }); cek(ids.length === 94, 'Alat di laci: ' + ids.length); for (const n of ids) { await ke('laci'); await p.getByLabel('Cari alat').fill(n); await p.locator('.daftar-alat .petak').first().click(); await p.locator('.alat main:visible').waitFor(); await tunggu(250); cek(!await p.getByText(/tersandung|belum terunduh/).count(), 'Gagal dibuka: ' + n) } await ke('laci'); cek(!g.length, g.join('; ')) },
  async 'senter lewat plugin'() { const r = await Hp('senter', { on: true }).then(() => 'nyala', e => String(e.message ?? e)); await Hp('senter', { on: false }).catch(() => {}); console.log('  senter:', r); cek(r === 'nyala' || /tidak punya lampu|dipakai aplikasi lain/.test(r), r) },
  async 'kecerahan layar'() { await Hp('kecerahan', { nilai: 0 }); await Hp('kecerahan', { nilai: -1 }) },
  async 'pengingat terjadwal'() { await p.evaluate(async () => { const L = window.Capacitor.Plugins.LocalNotifications; await L.schedule({ notifications: [{ id: 77, title: 'Uji Laci', body: 'x', isExactNotification: false, schedule: { at: new Date(Date.now() + 3600e3), allowWhileIdle: true } }] }) }); cek((await p.evaluate(() => window.Capacitor.Plugins.LocalNotifications.getPending())).notifications.some(n => n.id === 77), 'Tidak terjadwal'); await p.evaluate(() => window.Capacitor.Plugins.LocalNotifications.cancel({ notifications: [{ id: 77 }] })) },
  async 'rekam suara tetap jalan saat layar mati'() {
    await ke('alat/rekam'); await klik('Rekam'); await p.getByTestId('lama').waitFor(); await tunggu(1500); sh('input keyevent KEYCODE_SLEEP'); await tunggu(10_000); cek(/Layanan/.test(sh(`dumpsys activity services ${PKG}`)), 'Layanan mati saat layar mati'); nyala(); await tunggu(1500)
    await klik('Tandai'); await klik('Selesai'); await p.getByText('Penanda', { exact: true }).waitFor(); const r = await p.locator('audio').evaluate(a => new Promise(ok => { const c = () => ok({ d: a.duration, e: a.error?.message }); if (a.readyState >= 1) c(); else { a.onloadedmetadata = c; a.onerror = c } })); console.log('  rekaman', JSON.stringify(r)); cek(r.d > 10, 'Rekaman cuma ' + JSON.stringify(r)); cek(!(await Hp('layananStatus')).jenis, 'Layanan tidak berhenti')
  },
  async 'rute tetap terekam saat layar mati'() {
    const geo = (la, lo) => adb('emu', 'geo', 'fix', lo.toFixed(6), la.toFixed(6)); geo(-6.2, 106.8); await ke('alat/lari'); await klik('Mulai'); await p.getByTestId('jarak').waitFor(); await tunggu(2500); sh('input keyevent KEYCODE_SLEEP'); for (let i = 1; i <= 40; i++) { geo(-6.2 + i * .00004, 106.8); await tunggu(1000) } nyala(); await tunggu(4000)
    const km = Number((await p.getByTestId('jarak').innerText()).match(/[\d,]+/)[0].replace(',', '.')); console.log('  jarak', km, 'km, seharusnya sekitar 0,18'); cek(km > .12 && km < .24, 'Jarak ' + km); await p.getByRole('button', { name: 'Tahan untuk selesai' }).click({ delay: 1200 }); await p.getByText('Rata-rata').waitFor()
  },
  async 'rute selamat walau proses dimatikan'() {
    const geo = (la, lo) => adb('emu', 'geo', 'fix', lo.toFixed(6), la.toFixed(6)); await ke('alat/perjalanan'); geo(-6.3, 106.8); await klik('Mulai perjalanan'); await p.getByTestId('km').waitFor(); for (let i = 1; i <= 25; i++) { geo(-6.3 + i * .0001, 106.8); await tunggu(1000) } await tunggu(6000); sh(`am force-stop ${PKG}`); await tunggu(1500); await buka(); await tunggu(3000); await ke('alat/perjalanan'); const km = Number((await p.getByTestId('km').innerText()).match(/[\d,]+/)[0].replace(',', '.')); console.log('  pulih', km, 'km'); cek(km >= .2, 'Pulih cuma ' + km); await klik('Selesai')
  },
  async 'pintasan ikon membuka alat'() { sh(`am start -a android.intent.action.VIEW -n ${PKG}/.MainActivity --es buka bukti`); await p.waitForFunction(() => location.hash.endsWith('alat/bukti')) },
  async 'terima foto dari menu Bagikan'() {
    adb('push', join(BAHAN, 'foto.jpg'), '/sdcard/Pictures/uji-laci.jpg'); sh('content call --uri content://media --method scan_volume --arg external_primary'); const m = sh('content query --uri content://media/external/images/media --projection _id:_display_name').match(/_id=(\d+), _display_name=uji-laci\.jpg/); cek(m, 'Foto tidak terdaftar di galeri')
    /* -d perlu: `am` memberi izin baca hanya untuk alamat data, sedangkan menu Bagikan asli memberikannya untuk EXTRA_STREAM juga. */ sh(`am start -a android.intent.action.SEND -d content://media/external/images/media/${m[1]} -t image/jpeg --eu android.intent.extra.STREAM content://media/external/images/media/${m[1]} --grant-read-uri-permission -n ${PKG}/.MainActivity`); await p.getByText('Berkas diterima').waitFor().catch(async e => { console.log('  di layar:', (await p.locator('.toast-host').innerText().catch(() => '')) || '(tidak ada pesan)'); throw e }); await p.locator('dialog[open]').getByRole('button', { name: /^Kompres foto/ }).click(); await p.getByRole('button', { name: 'Kompres foto', exact: true }).click(); const mulai = Date.now(); await p.locator('[data-testid=hasil]:visible').last().waitFor({ timeout: 120_000 }); console.log('  kompres foto', ((Date.now() - mulai) / 1000).toFixed(1), 'detik'); await p.getByRole('button', { name: 'Simpan', exact: true }).last().click(); await p.getByText(/Tersimpan di Dokumen/).waitFor(); cek(/jpg/.test(sh('ls /sdcard/Documents/Laci')), 'Berkas tidak ada di Dokumen/Laci')
  },
  async 'kamera menyala'() { await ke('alat/kaca-pembesar'); await p.waitForFunction(() => document.querySelector('[data-testid=kamera]')?.videoWidth > 0, null, { timeout: 30_000 }) },
  async 'sidik jari dilaporkan jujur'() { const b = await Hp('bioAda', { nama: 'brankas' }); console.log('  ', JSON.stringify(b)); cek(b.bisa === false && b.ada === false, 'Emulator tanpa sidik jari mengaku bisa') },
}
const br = await chromium.launch(); await buatBahan(br); await br.close(); nyala(); await buka(); let gagal = 0
for (const [n, f] of Object.entries(UJI)) { const t = Date.now(); try { await f(); console.log(`✓ ${n} ${((Date.now() - t) / 1000).toFixed(1)}s`) } catch (e) { gagal++; console.log(`✗ ${n}: ${e.message.split('\n').slice(0, 4).join(' ')}`); try { nyala() } catch { console.log('Emulatornya mati, sisanya tidak bisa diuji'); process.exit(1) } await tunggu(500) } writeFileSync(join(OUT, n.replace(/ /g, '-') + '.png'), await hp.screenshot().catch(() => '')) }
if (gagal) { try { writeFileSync(join(OUT, 'logcat.txt'), adb('logcat', '-d', '-t', '3000')) } catch { /* tidak wajib */ } }
await hp.close(); console.log(`\n${Object.keys(UJI).length - gagal}/${Object.keys(UJI).length} lulus`); process.exit(gagal ? 1 : 0)
