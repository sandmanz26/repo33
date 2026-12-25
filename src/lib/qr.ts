import type { ReadResult } from 'zxing-wasm/reader'
/** teliti: juga mencari kode yang miring, kecil, atau kabur. Beberapa kali lebih lambat, jadi untuk video hanya sesekali. */
export async function bacaKode(src: Blob | ImageData, teliti = true): Promise<ReadResult | null> {
  const z = await import('zxing-wasm/reader'), u = new URL('./vendor/zxing/zxing_reader.wasm', document.baseURI).href
  z.prepareZXingModule({ overrides: { locateFile: () => u } })
  return (await z.readBarcodes(src, { tryHarder: teliti, tryRotate: teliti, tryInvert: teliti, tryDownscale: teliti, maxNumberOfSymbols: 1 })).find(r => r.isValid) ?? null
}
export interface Isi { jenis: string; judul: string; rinci: [string, string][]; url?: string; awas: string[]; salin: string }
export function tafsir(t: string): Isi {
  const dasar = { awas: [] as string[], salin: t, rinci: [] as [string, string][] }
  if (/^https?:\/\//i.test(t)) {
    let u: URL; try { u = new URL(t) } catch { return { ...dasar, jenis: 'teks', judul: 'Teks', rinci: [['Isi', t]] } }
    const h = u.hostname, awas: string[] = []
    if (u.protocol === 'http:') awas.push('Situs ini tidak memakai sambungan aman (http). Jangan isi data pribadi.')
    if (/^\d+(\.\d+){3}$/.test(h)) awas.push('Alamatnya berupa angka IP, bukan nama situs.')
    if (h.includes('xn--')) awas.push('Nama situs memakai huruf khusus yang bisa meniru situs lain.')
    if (u.username) awas.push('Bagian sebelum tanda @ bisa menyamarkan alamat sebenarnya.')
    if (/^(bit\.ly|s\.id|tinyurl\.com|t\.co|cutt\.ly|goo\.gl|is\.gd|rb\.gy|shorturl\.at|linktr\.ee)$/i.test(h)) awas.push('Tautan pendek. Tujuan sebenarnya baru terlihat setelah dibuka.')
    if (/\.apk($|\?)/i.test(u.href)) awas.push('Tautan ini mengunduh aplikasi (APK). Ini cara umum penipuan di Indonesia.')
    return { ...dasar, jenis: 'tautan', judul: h, rinci: [['Alamat lengkap', t]], url: u.href, awas }
  }
  if (/^WIFI:/i.test(t)) { const f = (k: string) => t.match(new RegExp(`(?:^WIFI:|;)${k}:((?:\\\\.|[^;\\\\])*)`, 'i'))?.[1].replace(/\\(.)/g, '$1') ?? ''; return { ...dasar, jenis: 'wifi', judul: f('S') || 'WiFi', rinci: [['Nama', f('S')], ['Kata sandi', f('P') || 'tanpa kata sandi']], salin: f('P') || f('S') } }
  if (/^000201/.test(t)) { const o: Record<string, string> = {}; for (let i = 0; i + 4 <= t.length;) { const n = Number(t.slice(i + 2, i + 4)); if (Number.isNaN(n)) break; o[t.slice(i, i + 2)] = t.slice(i + 4, i + 4 + n); i += 4 + n } return { ...dasar, jenis: 'qris', judul: o['59'] || 'QRIS', rinci: [['Nama merchant', o['59'] ?? '-'], ['Kota', o['60'] ?? '-'], ...(o['54'] ? [['Nominal', 'Rp' + Number(o['54']).toLocaleString('id-ID')] as [string, string]] : [])], awas: ['Bayar lewat aplikasi bank atau dompet digital, dan cocokkan nama merchant di atas dengan tokonya.'] } }
  if (/^BEGIN:VCARD/i.test(t)) { const g = (k: string) => t.match(new RegExp(`^${k}[^:\\n]*:(.+)$`, 'im'))?.[1].trim() ?? ''; return { ...dasar, jenis: 'kontak', judul: g('FN') || 'Kontak', rinci: ([['Telepon', g('TEL')], ['Email', g('EMAIL')], ['Perusahaan', g('ORG')]] as [string, string][]).filter(x => x[1]) } }
  if (/^otpauth/i.test(t)) return { ...dasar, jenis: 'otp', judul: 'Kode verifikasi 2 langkah', rinci: [], awas: ['Ini kunci rahasia akunmu. Tambahkan lewat alat “Kode verifikasi”, jangan dibagikan.'], salin: '' }
  return { ...dasar, jenis: 'teks', judul: /^\d{8,14}$/.test(t) ? 'Barcode' : 'Teks', rinci: [['Isi', t]] }
}
