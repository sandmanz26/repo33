import { namaDasar, type Berkas } from './files'

/* iOS menolak canvas di atas ±16,7 juta piksel, jadi semua gambar dibatasi di bawah itu. */
const MAX_AREA = 16_000_000

export function kanvas(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  return c
}
export const ctx2d = (c: HTMLCanvasElement, baca = false) => c.getContext('2d', { willReadFrequently: baca })!

async function bitmap(f: Blob, name = ''): Promise<ImageBitmap> {
  try { return await createImageBitmap(f, { imageOrientation: 'from-image' }) } catch {
    if (/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(name)) {
      const { heicTo } = await import('heic-to')
      return createImageBitmap(await heicTo({ blob: f, type: 'image/jpeg', quality: .95 }) as Blob)
    }
    throw new Error(`${name || 'Berkas ini'} tidak bisa dibuka sebagai gambar.`)
  }
}

export async function muatGambar(f: Blob & { name?: string }, maxSisi = 6000): Promise<HTMLCanvasElement> {
  const b = await bitmap(f, f.name)
  const s = Math.min(1, maxSisi / Math.max(b.width, b.height), Math.sqrt(MAX_AREA / (b.width * b.height)))
  const c = kanvas(b.width * s, b.height * s), x = ctx2d(c)
  x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close()
  return c
}

/** Mengecilkan bertahap setengah-setengah: hasilnya jauh lebih tajam daripada sekali loncat. */
export function ubahUkuran(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  let cur = src
  while (cur.width / 2 > w && cur.height / 2 > h) { const n = kanvas(cur.width / 2, cur.height / 2); ctx2d(n).drawImage(cur, 0, 0, n.width, n.height); cur = n }
  const o = kanvas(w, h), x = ctx2d(o); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, o.width, o.height)
  return o
}
export function putar(src: HTMLCanvasElement, q: number) {
  q = ((q % 4) + 4) % 4; if (!q) return src
  const c = kanvas(q % 2 ? src.height : src.width, q % 2 ? src.width : src.height), x = ctx2d(c)
  x.translate(c.width / 2, c.height / 2); x.rotate((q * Math.PI) / 2); x.drawImage(src, -src.width / 2, -src.height / 2)
  return c
}

/** Putar beberapa derajat; sudut kosongnya diisi putih dan ukurannya tetap. */
export function miringkan(src: HTMLCanvasElement, d: number) {
  if (!d) return src
  const c = kanvas(src.width, src.height), x = ctx2d(c); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'
  x.translate(c.width / 2, c.height / 2); x.rotate((d * Math.PI) / 180); x.drawImage(src, -c.width / 2, -c.height / 2); return c
}
/** Dimensi tepat: dipotong di tengah, atau dimuat utuh dengan tepi putih. */
export function pasDimensi(src: HTMLCanvasElement, w: number, h: number, potong: boolean) {
  const s = (potong ? Math.max : Math.min)(w / src.width, h / src.height), k = ubahUkuran(src, src.width * s, src.height * s), c = kanvas(w, h), x = ctx2d(c)
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(k, Math.round((w - k.width) / 2), Math.round((h - k.height) / 2)); return c
}
export type Format = 'image/jpeg' | 'image/webp' | 'image/png'
export const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' }
const enkode = async (c: HTMLCanvasElement, type: Format, q: number) => { const b = await new Promise<Blob | null>(r => c.toBlob(r, type, q)); if (!b) throw new Error('Gambar terlalu besar untuk memori perangkat ini.'); return b }
/** Siap ditulis berkali-kali: JPEG diberi dasar putih, dan pikselnya disimpan di memori biasa supaya tidak dibaca ulang dari kartu grafis tiap kali. */
const siapTulis = (c: HTMLCanvasElement, type: Format) => { const s = kanvas(c.width, c.height), x = s.getContext('2d', { willReadFrequently: true }); if (!x) throw new Error('Gambar terlalu besar untuk memori perangkat ini.'); if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, s.width, s.height) } x.drawImage(c, 0, 0); return s }
export const keBlob = async (c: HTMLCanvasElement, type: Format = 'image/jpeg', q = .9): Promise<Blob> => enkode(type === 'image/jpeg' ? siapTulis(c, type) : c, type, q)

/** Cari kualitas tertinggi yang muat di target; kalau kualitas minimum pun belum muat, baru dimensinya dikecilkan. */
export async function keTarget(c: HTMLCanvasElement, type: Format, max: number, kunciDimensi = false): Promise<{ blob: Blob; w: number; h: number; q: number; pas: boolean }> {
  let cur = c
  for (let i = 0; i < 14; i++) {
    const s = siapTulis(cur, type), hasil = (blob: Blob, q: number, pas = true) => ({ blob, w: cur.width, h: cur.height, q, pas }); let kecil: Blob
    if (type === 'image/png') { kecil = await enkode(s, type, 1); if (kecil.size <= max) return hasil(kecil, 1) }
    else {
      let lo = i < 8 ? .5 : .25, hi = .95, best = kecil = await enkode(s, type, lo)
      if (best.size <= max) {
        const top = await enkode(s, type, hi); if (top.size <= max) return hasil(top, hi)
        let bq = lo; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2, b = await enkode(s, type, m); if (b.size <= max) { best = b; bq = lo = m } else hi = m }
        return hasil(best, bq)
      }
    }
    if (kunciDimensi || Math.min(cur.width, cur.height) < 60) { const b = await enkode(s, type, .25); return hasil(b, .25, b.size <= max) }
    // Makin jauh dari target, makin besar langkahnya. Dikecilkan dari aslinya, bukan dari hasil sebelumnya, supaya tetap tajam.
    const r = Math.min(.92, Math.max(.5, Math.sqrt(max / kecil.size))), w = cur.width * r, h = cur.height * r; cur = ubahUkuran(c, w, h)
  }
  const blob = await keBlob(cur, type, .25)
  return { blob, w: cur.width, h: cur.height, q: .25, pas: blob.size <= max }
}

/** Menulis kepadatan cetak di kepala JFIF, supaya “cetak ukuran asli” benar-benar sesuai milimeternya. */
export async function denganDpi(b: Blob, dpi = 300) {
  const a = new Uint8Array(await b.arrayBuffer())
  if (a[2] !== 0xff || a[3] !== 0xe0 || a[6] !== 0x4a) return b
  a[13] = 1; a[14] = a[16] = dpi >> 8; a[15] = a[17] = dpi & 255
  return new Blob([a], { type: b.type })
}
export const jadiBerkas = async (c: HTMLCanvasElement, asal: string, akhiran: string, type: Format = 'image/jpeg', q = .92): Promise<Berkas> =>
  ({ name: `${namaDasar(asal)}${akhiran}.${EXT[type]}`, blob: await keBlob(c, type, q) })

/* ---------- Metadata (tanpa mengompres ulang gambarnya) ---------- */
export interface Meta { format: string; kamera?: string; waktu?: string; gps?: { lat: number; lon: number }; perangkatLunak?: string; orientasi?: number; bagian: string[] }

function bacaTiff(v: DataView, base: number, m: Meta) {
  const le = v.getUint16(base) === 0x4949, u16 = (o: number) => v.getUint16(o, le), u32 = (o: number) => v.getUint32(o, le)
  const ukuran = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8]
  const ifd = (o: number, cb: (tag: number, type: number, cnt: number, at: number) => void) => {
    if (o + 2 > v.byteLength) return
    for (let i = 0, n = u16(o); i < n; i++) { const e = o + 2 + i * 12; if (e + 12 > v.byteLength) return; const t = u16(e + 2), c = u32(e + 4), sz = (ukuran[t] ?? 1) * c; cb(u16(e), t, c, sz > 4 ? base + u32(e + 8) : e + 8) }
  }
  const str = (at: number, n: number) => { let s = ''; for (let i = 0; i < n && at + i < v.byteLength; i++) { const c = v.getUint8(at + i); if (!c) break; s += String.fromCharCode(c) } return s.trim() }
  const rat = (at: number) => u32(at) / (u32(at + 4) || 1)
  let make = '', model = ''
  ifd(base + u32(base + 4), (tag, _t, n, at) => {
    if (tag === 0x10f) make = str(at, n); if (tag === 0x110) model = str(at, n); if (tag === 0x131) m.perangkatLunak = str(at, n); if (tag === 0x112) m.orientasi = u16(at); if (tag === 0x132) m.waktu ??= str(at, n)
    if (tag === 0x8769) ifd(base + u32(at), (t2, _x, n2, a2) => { if (t2 === 0x9003) m.waktu = str(a2, n2) })
    if (tag === 0x8825) {
      let la = 0, lo = 0, ns = 'N', ew = 'E', ada = 0
      ifd(base + u32(at), (t2, _x, n2, a2) => { if (t2 === 1) ns = str(a2, n2); if (t2 === 3) ew = str(a2, n2); if (t2 === 2 || t2 === 4) { const d = rat(a2) + rat(a2 + 8) / 60 + rat(a2 + 16) / 3600; t2 === 2 ? (la = d) : (lo = d); ada++ } })
      if (ada === 2 && (la || lo)) m.gps = { lat: ns === 'S' ? -la : la, lon: ew === 'W' ? -lo : lo }
    }
  })
  const k = model.startsWith(make) ? model : `${make} ${model}`; if (k.trim()) m.kamera = k.trim()
}

const APP_BUANG = new Set([0xe1, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xeb, 0xec, 0xed, 0xef, 0xfe])
const PNG_BUANG = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'])

/** Membaca metadata sekaligus menyusun berkas bersih. Data pikselnya disalin byte demi byte. */
export function bersihkan(buf: ArrayBuffer): { meta: Meta; bersih: Uint8Array | null } {
  const u = new Uint8Array(buf), v = new DataView(buf)
  if (u.length > 4 && u[0] === 0xff && u[1] === 0xd8) {
    const meta: Meta = { format: 'JPEG', bagian: [] }, keep: Uint8Array[] = [u.subarray(0, 2)]
    let o = 2
    while (o + 4 <= u.length && u[o] === 0xff) {
      const id = u[o + 1]; if (id === 0xda) break
      if (id === 0xff) { o++; continue }
      const len = v.getUint16(o + 2) + 2, seg = u.subarray(o, o + len), tanda = String.fromCharCode(...seg.subarray(4, 33))
      if (id === 0xe1 && tanda.startsWith('Exif')) { meta.bagian.push('EXIF'); try { bacaTiff(new DataView(buf, 0, Math.min(u.length, o + len)), o + 10, meta) } catch { /* EXIF rusak: tetap dibuang */ } }
      else if (id === 0xe1) meta.bagian.push('XMP'); else if (id === 0xed) meta.bagian.push('IPTC'); else if (id === 0xfe) meta.bagian.push('Komentar'); else if (APP_BUANG.has(id)) meta.bagian.push(`APP${id - 0xe0}`)
      if (!APP_BUANG.has(id)) keep.push(seg)
      o += len
    }
    // Buntut setelah EOI (mis. video Motion Photo) ikut dibuang: cari penanda akhir gambar utama.
    let end = o; while (end + 1 < u.length && !(u[end] === 0xff && u[end + 1] === 0xd9)) end++
    if (end + 2 < u.length) meta.bagian.push('Data tersembunyi di ujung berkas')
    keep.push(u.subarray(o, end + 2))
    if (meta.orientasi && meta.orientasi > 1) {
      // Arah foto wajib ikut, kalau tidak foto akan terbaring. Ditulis ulang sebagai EXIF mini berisi satu nilai itu saja.
      keep.splice(1, 0, new Uint8Array([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, meta.orientasi, 0, 0, 0, 0, 0, 0]))
    }
    return { meta, bersih: gabung(keep) }
  }
  if (u.length > 8 && v.getUint32(0) === 0x89504e47) {
    const meta: Meta = { format: 'PNG', bagian: [] }, keep: Uint8Array[] = [u.subarray(0, 8)]
    for (let o = 8; o + 12 <= u.length;) {
      const len = v.getUint32(o) + 12, t = String.fromCharCode(...u.subarray(o + 4, o + 8))
      if (PNG_BUANG.has(t)) { meta.bagian.push(t); if (t === 'eXIf') try { bacaTiff(v, o + 8, meta) } catch { /* abaikan */ } } else keep.push(u.subarray(o, o + len))
      o += len; if (t === 'IEND') break
    }
    return { meta, bersih: gabung(keep) }
  }
  return { meta: { format: 'Lainnya', bagian: [] }, bersih: null }
}
const gabung = (a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length } return o }
