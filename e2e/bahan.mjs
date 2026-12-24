// Membuat semua berkas uji sekali di e2e/out/bahan. orang.jpg: Eileen Collins, foto NASA (domain publik).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib'

const here = import.meta.dirname
export const BAHAN = join(here, 'out/bahan')
export async function buatBahan(browser) {
  mkdirSync(BAHAN, { recursive: true })
  const tulis = (n, b) => writeFileSync(join(BAHAN, n), b), p = await browser.newPage()
  const orang = 'data:image/jpeg;base64,' + readFileSync(join(here, 'fixtures/orang.jpg')).toString('base64')
  const g = await p.evaluate(async src => {
    const im = new Image(); im.src = src; await im.decode()
    const kan = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }, b64 = (c, t = 'image/jpeg', q = .95) => c.toDataURL(t, q).split(',')[1]
    // Foto 2400 px dengan derau supaya ukurannya realistis.
    const [f, x] = kan(2400, 2400); x.drawImage(im, 0, 0, 2400, 2400); const d = x.getImageData(0, 0, 2400, 2400); for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) d.data[i] += Math.random() * 16 - 8; x.putImageData(d, 0, 0)
    // Kertas miring di meja gelap, dengan bayangan.
    const [k, y] = kan(1400, 1800); y.fillStyle = '#4a3527'; y.fillRect(0, 0, 1400, 1800); y.beginPath(); [[230, 180], [1200, 260], [1120, 1640], [160, 1540]].forEach(([a, b], i) => i ? y.lineTo(a, b) : y.moveTo(a, b)); y.closePath(); y.fillStyle = '#efe9da'; y.fill(); y.save(); y.transform(.985, .08, -.05, .99, 255, 215); y.fillStyle = '#222'; y.font = 'bold 54px sans-serif'; y.fillText('KUITANSI PEMBAYARAN', 60, 130); y.font = '40px sans-serif'; for (let i = 0; i < 16; i++) y.fillText('Baris nomor ' + (i + 1) + ' sebesar Rp125.000', 60, 240 + i * 68); y.restore(); const gr = y.createLinearGradient(0, 0, 1400, 1800); gr.addColorStop(.3, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.42)'); y.fillStyle = gr; y.fillRect(0, 0, 1400, 1800)
    const [t, z] = kan(1200, 700); z.fillStyle = '#fff'; z.fillRect(0, 0, 1200, 700); z.fillStyle = '#111'; z.font = '44px serif'; ['Rapat warga diadakan hari Sabtu', 'tanggal 12 Januari pukul 19.30', 'di balai desa Sukamaju.', 'Harap membawa iuran Rp50.000'].forEach((s, i) => z.fillText(s, 70, 130 + i * 110))
    // Video 4 detik 1280×720 dengan suara, direkam langsung oleh browser.
    const [v, w] = kan(1280, 720), ac = new AudioContext(), o = ac.createOscillator(), ds = ac.createMediaStreamDestination(); o.frequency.value = 440; o.connect(ds); o.start(); let n = 0; const id = setInterval(() => { w.drawImage(f, 0, (n * 9) % 1000, 2400, 1350, 0, 0, 1280, 720); w.fillStyle = '#fff'; w.font = '90px sans-serif'; w.fillText('bingkai ' + n++, 60, 120) }, 33)
    const st = v.captureStream(30); st.addTrack(ds.stream.getAudioTracks()[0]); const mr = new MediaRecorder(st, { mimeType: 'video/webm;codecs=vp8,opus', videoBitsPerSecond: 9e6 }), ch = []; mr.ondataavailable = e => ch.push(e.data); const jadi = new Promise(r => { mr.onstop = r }); mr.start(); await new Promise(r => setTimeout(r, 4000)); mr.stop(); await jadi; clearInterval(id); o.stop()
    const vid = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(new Blob(ch)) })
    return { foto: b64(f), kertas: b64(k), teks: b64(t, 'image/png'), vid }
  }, orang)
  // QR untuk kamera palsu Chromium (MJPEG = deretan JPEG).
  const { writeBarcode, prepareZXingModule } = await import('zxing-wasm/writer'); prepareZXingModule({ overrides: { wasmBinary: readFileSync(join(here, '../node_modules/zxing-wasm/dist/writer/zxing_writer.wasm')).buffer } })
  const svg = (await writeBarcode('https://bit.ly/laci-uji', { format: 'QRCode', scale: 8 })).svg
  const qr = await p.evaluate(async s => { const im = new Image(); im.src = 'data:image/svg+xml;base64,' + btoa(s); await im.decode(); const c = document.createElement('canvas'); c.width = 640; c.height = 480; const x = c.getContext('2d'); x.fillStyle = '#999'; x.fillRect(0, 0, 640, 480); x.fillStyle = '#fff'; x.fillRect(150, 70, 340, 340); x.imageSmoothingEnabled = false; x.drawImage(im, 170, 90, 300, 300); return c.toDataURL('image/jpeg', .95).split(',')[1] }, svg)
  await p.close()
  const buf = s => Buffer.from(s, 'base64')
  // EXIF dengan kamera dan GPS Monas (−6,1754; 106,8272) disisipkan ke foto.
  const u16 = n => [n & 255, n >> 8], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, n >>> 24], ent = (t, y, c, v) => [...u16(t), ...u16(y), ...u32(c), ...v], str = s => [...Buffer.from(s + '\0')]
  const mk = str('Uji Kamera'), ifd0 = 8 + 2 + 24 + 4, gps = ifd0 + mk.length, rat = a => a.flatMap(([n, d]) => [...u32(n), ...u32(d)]), gd = gps + 2 + 48 + 4
  const tiff = [...Buffer.from('II'), 42, 0, ...u32(8), ...u16(2), ...ent(0x10f, 2, mk.length, u32(ifd0)), ...ent(0x8825, 4, 1, u32(gps)), ...u32(0), ...mk, ...u16(4), ...ent(1, 2, 2, [83, 0, 0, 0]), ...ent(2, 5, 3, u32(gd)), ...ent(3, 2, 2, [69, 0, 0, 0]), ...ent(4, 5, 3, u32(gd + 24)), ...u32(0), ...rat([[6, 1], [10, 1], [3144, 100]]), ...rat([[106, 1], [49, 1], [3792, 100]])]
  const isi = [...Buffer.from('Exif\0\0'), ...tiff], len = isi.length + 2, foto = buf(g.foto)
  tulis('foto.jpg', Buffer.concat([foto.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 255, ...isi]), foto.subarray(2)]))
  tulis('qr.jpg', buf(qr)); tulis('qr.mjpeg', Buffer.concat(Array(10).fill(buf(qr))))
  tulis('kertas.jpg', buf(g.kertas)); tulis('teks.png', buf(g.teks)); tulis('video.webm', buf(g.vid))
  const doc = await PDFDocument.create(), h = await doc.embedFont(StandardFonts.HelveticaBold)
  for (let i = 1; i <= 5; i++) { const q = doc.addPage([595, 842]); q.drawText('Halaman uji ' + i, { x: 60, y: 740, size: 34, font: h }); q.drawRectangle({ x: 60, y: 200, width: 300, height: 200, color: rgb(i / 5, .4, .6) }) }
  tulis('lima.pdf', await doc.save())
  const berat = await PDFDocument.create(), e = await berat.embedJpg(foto); for (let i = 0; i < 3; i++) { const q = berat.addPage([595, 842]); q.drawImage(e, { x: 20, y: 140, width: 555, height: 555 }) }
  tulis('berat.pdf', await berat.save())
  const N = 44100 * 3, w = Buffer.alloc(44 + N * 2); w.write('RIFF', 0); w.writeUInt32LE(36 + N * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(44100, 24); w.writeUInt32LE(88200, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(N * 2, 40); for (let i = 0; i < N; i++) w.writeInt16LE(Math.sin((2 * Math.PI * 440 * i) / 44100) * 9000, 44 + i * 2)
  tulis('nada.wav', w)
}
