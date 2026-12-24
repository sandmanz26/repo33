import type { PDFDocumentProxy } from 'pdfjs-dist'
import { PDFArray, PDFDocument, PDFName, PDFNumber, PDFRawStream, StandardFonts, rgb, type PDFFont, type PDFPage } from '@cantoo/pdf-lib'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { kanvas, keBlob, muatGambar, ubahUkuran, ctx2d } from './image'
import { jenis } from './files'
import type { Kata } from './ocr'
import { mintaTeks } from '../ui/dialog'

export { PDFDocument, StandardFonts, rgb }
export const A4: [number, number] = [595.28, 841.89]

async function pdfjs() {
  const m = await import('pdfjs-dist/legacy/build/pdf.min.mjs') as unknown as typeof import('pdfjs-dist')
  m.GlobalWorkerOptions.workerSrc = workerUrl
  // Satu pekerja dipakai bersama; tanpa ini tiap PDF yang dibuka menyalakan pekerja baru.
  pekerja ??= new m.PDFWorker()
  return m
}
let pekerja: InstanceType<(typeof import('pdfjs-dist'))['PDFWorker']> | undefined
export class Batal extends Error { constructor() { super('Dibatalkan') } }

export interface Terbuka { bytes: Uint8Array; view: PDFDocumentProxy; sandi?: string; name: string }
/** Membuka PDF; kalau berkasnya terkunci, minta kata sandinya. */
export async function bukaPdf(f: Blob & { name?: string }): Promise<Terbuka> {
  const bytes = new Uint8Array(await f.arrayBuffer()), lib = await pdfjs(), v = new URL('./vendor/pdf/', document.baseURI).href, name = f.name ?? 'dokumen.pdf'
  let sandi: string | undefined
  for (;;) {
    try {
      const view = await lib.getDocument({ worker: pekerja, data: bytes.slice(), password: sandi, cMapUrl: v + 'cmaps/', cMapPacked: true, standardFontDataUrl: v + 'standard_fonts/', wasmUrl: v + 'wasm/', isEvalSupported: false } as Parameters<typeof lib.getDocument>[0]).promise
      return { bytes, view, sandi, name }
    } catch (e) {
      if ((e as Error).name === 'PasswordException') {
        const s = await mintaTeks({ judul: 'PDF ini terkunci', isi: sandi === undefined ? `Masukkan kata sandi untuk ${name}.` : 'Kata sandi salah. Coba lagi.', rahasia: true, ya: 'Buka' })
        if (s === null) throw new Batal(); sandi = s; continue
      }
      throw new Error(`${name} rusak atau bukan PDF.`)
    }
  }
}
export const muatPdf = (t: Pick<Terbuka, 'bytes' | 'sandi'>) => // Sandi kosong membuka PDF yang hanya membatasi cetak atau salin. Mengabaikan enkripsinya akan menghasilkan halaman kosong.
  PDFDocument.load(t.bytes, { password: t.sandi ?? '' })
/** asal: kalau PDF asalnya bersandi, hasilnya dikunci lagi dengan sandi yang sama. */
export const jadiPdf = async (d: PDFDocument, asal?: Pick<Terbuka, 'sandi'>) => { d.setProducer('Laci'); if (asal?.sandi) d.encrypt({ userPassword: asal.sandi, ownerPassword: asal.sandi }); return new Blob([(await d.save({ useObjectStreams: !asal?.sandi })) as BlobPart], { type: 'application/pdf' }) }

export const SANDI_SAMA = 'Hasilnya tetap terkunci dengan kata sandi yang sama seperti berkas asalnya.'
export const tutupPdf = (t: Terbuka) => t.view.loadingTask.destroy().catch(() => {})
export async function gambarHalaman(d: PDFDocumentProxy, no: number, lebar: number, rot = 0): Promise<HTMLCanvasElement> {
  const p = await d.getPage(no), r = (p.rotate + rot) % 360, v1 = p.getViewport({ scale: 1, rotation: r }), s = Math.min(lebar / v1.width, Math.sqrt(16e6 / (v1.width * v1.height))), v = p.getViewport({ scale: s, rotation: r }), c = kanvas(v.width, v.height)
  await p.render({ canvas: c, viewport: v, background: '#fff' } as Parameters<typeof p.render>[0]).promise
  p.cleanup()
  return c
}

/** Teks tak terlihat di atas gambar pindaian, supaya PDF bisa dicari dan disalin. letak = kotak gambar di halaman. */
export function lapisTeks(p: PDFPage, f: PDFFont, kata: Kata[], letak: { x: number; y: number; w: number; h: number }) {
  for (const k of kata) {
    const s = bersihTeks(k.t, f); if (!s) continue
    const size = Math.max(2, Math.min(k.h * letak.h * .85, (k.w * letak.w) / Math.max(.1, f.widthOfTextAtSize(s, 1))))
    p.drawText(s + ' ', { x: letak.x + k.x * letak.w, y: letak.y + letak.h - (k.y + k.h * .8) * letak.h, size, font: f, opacity: 0 })
  }
}
/** Kartu seukuran KTP (85,6 × 54 mm) depan dan belakang di satu lembar A4, siap cetak ukuran asli. */
export async function halamanKartu(d: PDFDocument, cs: HTMLCanvasElement[]) {
  const mm = 72 / 25.4, W = 85.6 * mm, H = 53.98 * mm, p = d.addPage(A4)
  for (const [i, c] of cs.entries()) { const img = await d.embedJpg(await (await keBlob(c, 'image/jpeg', .9)).arrayBuffer()); p.drawImage(img, { x: (A4[0] - W) / 2, y: A4[1] - 60 * mm / 2 - (i + 1) * H - i * 12 * mm, width: W, height: H }) }
}
/** Menempelkan satu gambar jadi satu halaman PDF. */
export async function halamanGambar(d: PDFDocument, c: HTMLCanvasElement, o: { ukuran: 'a4' | 'pas'; tepi?: number; q?: number; kata?: Kata[]; font?: PDFFont }) {
  const img = await d.embedJpg(await (await keBlob(c, 'image/jpeg', o.q ?? .85)).arrayBuffer()), m = o.tepi ?? 0
  if (o.ukuran === 'pas') { const s = 595.28 / Math.min(c.width, c.height), p = d.addPage([c.width * s + 2 * m, c.height * s + 2 * m]); p.drawImage(img, { x: m, y: m, width: c.width * s, height: c.height * s }); return p }
  const [w, h] = c.width > c.height ? [A4[1], A4[0]] : A4, s = Math.min((w - 2 * m) / c.width, (h - 2 * m) / c.height), p = d.addPage([w, h])
  const letak = { x: (w - c.width * s) / 2, y: (h - c.height * s) / 2, w: c.width * s, h: c.height * s }
  p.drawImage(img, { x: letak.x, y: letak.y, width: letak.w, height: letak.h }); if (o.kata && o.font) lapisTeks(p, o.font, o.kata, letak)
  return p
}

export async function gabungkan(files: File[], maju?: (p: number) => void, terbuka?: (nama: string) => void) {
  const out = await PDFDocument.create()
  for (const [i, f] of files.entries()) {
    if (jenis(f) === 'pdf') { const t = await bukaPdf(f), s = await muatPdf(t); if (t.sandi) terbuka?.(t.name); for (const p of await out.copyPages(s, s.getPageIndices())) out.addPage(p); await tutupPdf(t) }
    else await halamanGambar(out, await muatGambar(f, 2400), { ukuran: 'a4', tepi: 0 })
    maju?.((i + 1) / files.length)
  }
  return jadiPdf(out)
}

/* ---------- Kompres ---------- */
const nama = (o: unknown) => (o instanceof PDFName ? o.asString() : o instanceof PDFArray && o.size() === 1 ? String(o.get(0)) : '')
/** Pembaca PDF mengabaikan putaran EXIF, sedangkan browser menerapkannya. Segmennya dibuang supaya keduanya sama. */
function tanpaExif(a: Uint8Array) {
  const o: Uint8Array[] = [a.subarray(0, 2)]; let i = 2
  while (i + 4 < a.length && a[i] === 0xff && a[i + 1] !== 0xda) { const n = 2 + (a[i + 2] << 8 | a[i + 3]); if (a[i + 1] !== 0xe1) o.push(a.subarray(i, i + n)); i += n }
  const r = new Uint8Array(o.reduce((x, y) => x + y.length, 0) + a.length - i); let p = 0; for (const x of [...o, a.subarray(i)]) { r.set(x, p); p += x.length } return r
}
async function kecilkanGambar(d: PDFDocument, maks: number, q: number) {
  const c = d.context; let n = 0
  for (const [ref, obj] of c.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || nama(obj.dict.get(PDFName.of('Subtype'))) !== '/Image' || nama(obj.dict.lookup(PDFName.of('Filter'))) !== '/DCTDecode') continue
    const csRaw = obj.dict.lookup(PDFName.of('ColorSpace'))
    const komponen = csRaw instanceof PDFName ? { '/DeviceRGB': 3, '/DeviceGray': 1 }[csRaw.asString()] ?? 0 : csRaw instanceof PDFArray && String(csRaw.get(0)) === '/ICCBased' ? (csRaw.lookup(1) as PDFRawStream)?.dict?.lookup(PDFName.of('N')) instanceof PDFNumber ? ((csRaw.lookup(1) as PDFRawStream).dict.lookup(PDFName.of('N')) as PDFNumber).asNumber() : 0 : 0
    if (komponen !== 3 && komponen !== 1) continue // CMYK dan warna indeks dibiarkan: browser akan salah menafsirkan warnanya
    if (obj.dict.has(PDFName.of('Decode'))) continue
    try {
      const b = await createImageBitmap(new Blob([tanpaExif(obj.contents) as BlobPart], { type: 'image/jpeg' })), k = kanvas(b.width, b.height); ctx2d(k).drawImage(b, 0, 0); b.close()
      const s = Math.min(1, maks / Math.max(k.width, k.height)), r = s < 1 ? ubahUkuran(k, k.width * s, k.height * s) : k, jpg = new Uint8Array(await (await keBlob(r, 'image/jpeg', q)).arrayBuffer())
      if (jpg.length > obj.contents.length * .92) continue
      const dict = obj.dict.clone(c)
      dict.set(PDFName.of('Width'), PDFNumber.of(r.width)); dict.set(PDFName.of('Height'), PDFNumber.of(r.height)); dict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB')); dict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8)); dict.set(PDFName.of('Filter'), PDFName.of('DCTDecode')); dict.delete(PDFName.of('DecodeParms'))
      c.assign(ref, PDFRawStream.of(dict, jpg)); n++
    } catch { /* gambar yang tak terbaca dibiarkan apa adanya */ }
  }
  return n
}
export async function raster(t: Terbuka, lebar: number, q: number, maju?: (p: number) => void) {
  const out = await PDFDocument.create()
  for (let i = 1; i <= t.view.numPages; i++) {
    const v = (await t.view.getPage(i)).getViewport({ scale: 1 }), c = await gambarHalaman(t.view, i, lebar), img = await out.embedJpg(await (await keBlob(c, 'image/jpeg', q)).arrayBuffer())
    out.addPage([v.width, v.height]).drawImage(img, { x: 0, y: 0, width: v.width, height: v.height }); maju?.(i / t.view.numPages)
  }
  return jadiPdf(out, t)
}
export const TINGKAT = [{ maks: 2000, q: .78 }, { maks: 1500, q: .62 }, { maks: 1050, q: .48 }] as const
/** mode angka: satu tingkat. mode target: naikkan tekanan sampai muat; jadi gambar hanya sebagai jalan terakhir. */
export async function kompresPdf(t: Terbuka, o: { tingkat?: number; target?: number; bolehRaster?: boolean }, maju?: (p: number) => void): Promise<{ blob: Blob; teksHilang: boolean }> {
  let best = new Blob([t.bytes as BlobPart], { type: 'application/pdf' })
  const coba = async (i: number) => { const d = await muatPdf(t); await kecilkanGambar(d, TINGKAT[i].maks, TINGKAT[i].q); const b = await jadiPdf(d, t); if (b.size < best.size) best = b }
  if (o.target === undefined) { await coba(o.tingkat ?? 1); return { blob: best, teksHilang: false } }
  if (best.size <= o.target) return { blob: best, teksHilang: false }
  for (let i = 0; i < 3; i++) { await coba(i); maju?.((i + 1) / 8); if (best.size <= o.target) return { blob: best, teksHilang: false } }
  if (!o.bolehRaster) return { blob: best, teksHilang: false }
  let last = best, hilang = false
  for (const [i, [w, q]] of ([[1100, .55], [900, .42], [720, .34], [560, .28]] as const).entries()) { const b = await raster(t, w, q); maju?.((4 + i) / 8); if (b.size < last.size) { last = b; hilang = true } if (last.size <= o.target) break }
  return { blob: last, teksHilang: hilang }
}

/* ---------- Penulis dokumen (invoice, CV, surat) ---------- */
const GANTI: Record<string, string> = { '−': '-', '→': '->', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ', '✓': 'v', '≤': '<=', '≥': '>=', '\t': '    ' }
/** Font bawaan PDF hanya mengenal huruf Latin. Karakter lain diganti, bukan membuat aplikasi berhenti. */
const hilang = new Set<string>()
/** Karakter yang tidak bisa dicetak sejak dokumen terakhir dimulai, supaya pengguna diberi tahu. */
export const karakterHilang = () => [...hilang].join(' ')
export const catatanHilang = () => (hilang.size ? `Karakter ini tidak bisa dicetak dan dilewati: ${karakterHilang()}` : '')
export function bersihTeks(s: string, f: PDFFont) {
  const cs = new Set(f.getCharacterSet())
  return [...s.normalize('NFC')].map(c => (c === '\n' || cs.has(c.codePointAt(0)!) ? c : GANTI[c] ?? (() => { const b = c.normalize('NFD')[0]; if (cs.has(b.codePointAt(0)!)) return b; if (!/[\u200b-\u200f\ufe0f\u2060\u00ad]/.test(c)) hilang.add(c); return '' })())).join('')
}
export function bungkus(s: string, f: PDFFont, size: number, w: number): string[] {
  const out: string[] = []; w = Math.max(24, w)
  for (const para of bersihTeks(s, f).split('\n')) {
    let line = ''
    for (let word of para.split(' ')) {
      while (f.widthOfTextAtSize(word, size) > w) { let i = word.length; while (i > 1 && f.widthOfTextAtSize(word.slice(0, i), size) > w) i--; if (line) { out.push(line); line = '' } out.push(word.slice(0, i)); word = word.slice(i) }
      const t = line ? `${line} ${word}` : word
      if (f.widthOfTextAtSize(t, size) > w) { out.push(line); line = word } else line = t
    }
    out.push(line)
  }
  return out
}
export interface Gaya { size?: number; f?: PDFFont; x?: number; w?: number; lh?: number; warna?: [number, number, number]; rata?: 'kiri' | 'kanan' | 'tengah' | 'penuh'; setelah?: number }
export class Penulis {
  page!: PDFPage; y = 0
  constructor(public d: PDFDocument, public reg: PDFFont, public bold: PDFFont, public miring: PDFFont, public m = 56, public size: [number, number] = A4) { this.baru() }
  static async buat(serif = false, m = 56) { hilang.clear(); const d = await PDFDocument.create(), F = StandardFonts; return new Penulis(d, await d.embedFont(serif ? F.TimesRoman : F.Helvetica), await d.embedFont(serif ? F.TimesRomanBold : F.HelveticaBold), await d.embedFont(serif ? F.TimesRomanItalic : F.HelveticaOblique), m) }
  get lebar() { return this.size[0] - 2 * this.m }
  baru() { this.page = this.d.addPage(this.size); this.y = this.size[1] - this.m }
  butuh(h: number) { if (this.y - h < this.m) { this.baru(); return true } return false }
  teks(s: string, g: Gaya = {}) {
    const f = g.f ?? this.reg, size = g.size ?? 10.5, lh = (g.lh ?? 1.42) * size, x0 = g.x ?? this.m, w = g.w ?? this.lebar, c = g.warna ?? [.09, .1, .11], L = bungkus(s, f, size, w)
    L.forEach((t, i) => {
      this.butuh(lh); this.y -= lh
      const tw = f.widthOfTextAtSize(t, size), y = this.y + lh - size * .98, color = rgb(...c)
      const words = t.split(' ')
      if (g.rata === 'penuh' && i < L.length - 1 && L[i + 1] !== '' && words.length > 3 && tw > w * .7) { let x = x0; const gap = (w - words.reduce((a, b) => a + f.widthOfTextAtSize(b, size), 0)) / (words.length - 1); for (const k of words) { this.page.drawText(k, { x, y, size, font: f, color }); x += f.widthOfTextAtSize(k, size) + gap } }
      else if (t) this.page.drawText(t, { x: g.rata === 'kanan' ? x0 + w - tw : g.rata === 'tengah' ? x0 + (w - tw) / 2 : x0, y, size, font: f, color })
    })
    this.y -= g.setelah ?? 0
  }
  garis(tebal = .6, abu = .75, x = this.m, w = this.lebar) { this.page.drawRectangle({ x, y: this.y, width: w, height: tebal, color: rgb(abu, abu, abu) }) }
}
