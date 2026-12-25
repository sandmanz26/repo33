import { Penulis, rgb } from './pdf'
import { ambilMedia } from './media'
import { keBlob, muatGambar } from './image'

/* Bagian bersama laporan lapangan: kepala, tabel isian, dan halaman foto. */
export async function sisipFoto(p: Penulis, k: string, maks = 1400) {
  const b = await ambilMedia(k); if (!b) return null
  if (b.type === 'image/png') return p.d.embedPng(await b.arrayBuffer())
  return p.d.embedJpg(await (b.size < 450_000 && b.type === 'image/jpeg' ? b : await keBlob(await muatGambar(b, maks), 'image/jpeg', .78)).arrayBuffer())
}
export const ABU: [number, number, number] = [.38, .41, .44]
export function kepala(p: Penulis, judul: string, isi: [string, string][]) {
  p.teks(judul, { f: p.bold, size: 19, lh: 1.25, setelah: 8 }); p.garis(1.2, .2); p.y -= 10
  tabelIsian(p, isi); p.y -= 12
}
export function tabelIsian(p: Penulis, isi: [string, string][], w = 128) {
  for (const [a, b] of isi) { if (!b) continue; p.butuh(18); const y = p.y, hal = p.page; p.teks(a, { size: 10, w: w - 8, warna: ABU }); const y1 = p.y; if (p.page === hal) p.y = y; p.teks(b, { size: 10, x: p.m + w, w: p.lebar - w }); p.y = Math.min(p.y, p.page === hal ? y1 : p.y) - 3 }
}
/** Foto dalam kolom, tiap foto dengan keterangannya. */
export async function kisiFoto(p: Penulis, fs: { k: string; ket?: string }[], kol = 2, tinggi = 190, maju?: (i: number) => void) {
  const g = 12, w = (p.lebar - g * (kol - 1)) / kol
  for (let i = 0; i < fs.length; i += kol) {
    const baris = fs.slice(i, i + kol), im = []; for (const [j, f] of baris.entries()) { im.push(await sisipFoto(p, f.k)); maju?.(i + j + 1) }
    p.butuh(tinggi + 46); const atas = p.y; let bawah = atas
    for (const [j, m] of im.entries()) {
      const x = p.m + j * (w + g); p.page.drawRectangle({ x, y: atas - tinggi, width: w, height: tinggi, color: rgb(.94, .95, .955) })
      if (m) { const s = Math.min(w / m.width, tinggi / m.height); p.page.drawImage(m, { x: x + (w - m.width * s) / 2, y: atas - tinggi + (tinggi - m.height * s) / 2, width: m.width * s, height: m.height * s }) }
      p.y = atas - tinggi - 4; const t = baris[j].ket; if (t) p.teks(t.length > 220 ? t.slice(0, 217) + '…' : t, { size: 9, x, w, lh: 1.3 }); bawah = Math.min(bawah, p.y)
    }
    p.y = bawah - 12
  }
}
/** Kolom tanda tangan di bawah laporan. */
export async function kolomTtd(p: Penulis, ts: { peran: string; nama: string; ttd?: string }[], tempat = '') {
  p.butuh(150); if (tempat) p.teks(tempat, { size: 10, setelah: 6 }); const w = p.lebar / Math.max(2, ts.length), atas = p.y
  for (const [i, t] of ts.entries()) {
    const x = p.m + i * w; p.y = atas; p.teks(t.peran, { size: 10, x, w: w - 16 })
    if (t.ttd) { const m = await p.d.embedPng(t.ttd), s = Math.min((w - 40) / m.width, 62 / m.height); p.page.drawImage(m, { x, y: atas - 88 + (62 - m.height * s) / 2, width: m.width * s, height: m.height * s }) }
    p.page.drawRectangle({ x, y: atas - 92, width: w - 24, height: .7, color: rgb(.4, .4, .42) }); p.y = atas - 95; p.teks(t.nama || '(nama terang)', { size: 10, x, w: w - 16 })
  }
  p.y = atas - 118
}
/** Nomor halaman di semua halaman. */
export function nomori(p: Penulis, kaki = '') { const h = p.d.getPages(); h.forEach((x, i) => { const t = `Halaman ${i + 1} dari ${h.length}`; x.drawText(t, { x: p.size[0] - p.m - p.reg.widthOfTextAtSize(t, 8.5), y: 26, size: 8.5, font: p.reg, color: rgb(...ABU) }); if (kaki) x.drawText(kaki, { x: p.m, y: 26, size: 8.5, font: p.reg, color: rgb(...ABU) }) }) }
export async function sha256(b: Blob | string) { const h = await crypto.subtle.digest('SHA-256', typeof b === 'string' ? new TextEncoder().encode(b) : await b.arrayBuffer()); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('') }
