import { num, rp, tgl, ymd, jam } from './format'
export interface Barang { id: string; nama: string; kode: string; jual: number; modal: number; stok: number; min: number; satuan: string; kat: string; lokasi: string; foto?: string; /** jasa atau barang tanpa hitungan stok */ tanpaStok?: boolean; kedaluwarsa?: string }
export interface Mutasi { id: string; b: string; t: number; n: number; jns: 'masuk' | 'keluar' | 'opname' | 'jual' | 'batal'; ket: string; sisa: number }
export interface Baris { b?: string; nama: string; n: number; harga: number; modal: number; satuan: string }
export interface Jual { id: string; no: number; t: number; isi: Baris[]; diskon: number; total: number; bayar: number; cara: 'tunai' | 'qris' | 'transfer' | 'kasbon'; pelanggan: string; batal?: boolean; tutup?: string }
/** n minus berarti utang lama yang dicatat tanpa penjualan. */
export interface Bayaran { id: string; pelanggan: string; n: number; t: number; cara?: 'tunai' | 'transfer' }
/** "Pak Joko" dan "pak  joko" adalah orang yang sama. */
export const kunciOrang = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
const bulat = (n: number) => Math.round(n * 1000) / 1000

/** Satu-satunya jalan mengubah stok: jumlah barang dan catatan mutasinya selalu berubah bersama. */
export function gerakStok(bs: Barang[], ms: Mutasi[], g: { b: string; n: number; jns: Mutasi['jns']; ket?: string }[], id: () => string, t = Date.now()): { barang: Barang[]; mutasi: Mutasi[] } {
  const m = new Map(bs.map(b => [b.id, b])), baru: Mutasi[] = []
  for (const x of g) { const b = m.get(x.b); if (!b || b.tanpaStok || !x.n) continue; const sisa = bulat(b.stok + x.n); m.set(b.id, { ...b, stok: sisa }); baru.push({ id: id(), b: b.id, t, n: x.n, jns: x.jns, ket: x.ket ?? '', sisa }) }
  return { barang: bs.map(b => m.get(b.id)!), mutasi: [...ms, ...baru].slice(-20_000) }
}
export const menipis = (bs: Barang[]) => bs.filter(b => !b.tanpaStok && b.min > 0 && b.stok <= b.min)
export const cariKode = (bs: Barang[], k: string) => bs.find(b => b.kode && b.kode.replace(/^0+/, '') === k.replace(/^0+/, ''))
export const subtotal = (isi: Baris[]) => isi.reduce((a, x) => a + Math.round(x.n * x.harga), 0)
/** Uang pas dan pecahan yang wajar disodorkan pembeli. */
export function pecahan(total: number) { const o = new Set([total]); for (const p of [5000, 10_000, 20_000, 50_000, 100_000]) o.add(Math.ceil(total / p) * p); return [...o].filter(x => x > 0).sort((a, b) => a - b).slice(0, 6) }
/** Laba dihitung dari harga modal saat barang itu terjual, bukan harga modal sekarang. Barang tanpa harga modal tidak dihitung untung semuanya, melainkan disebutkan terpisah. */
export function ringkas(js: Jual[]) {
  const s = js.filter(j => !j.batal), omzet = s.reduce((a, j) => a + j.total, 0), tanpaModal = new Set<string>(), adaModal = s.some(j => j.isi.some(x => x.modal > 0)), laba = Math.round(s.reduce((a, j) => { const sub = subtotal(j.isi), sisa = sub ? j.total / sub : 0; return a + j.isi.reduce((b, x) => { if (!x.modal) { tanpaModal.add(x.nama); return b } return b + Math.round(x.n * x.harga) * sisa - Math.round(x.n * x.modal) }, 0) }, 0)), cara = { tunai: 0, qris: 0, transfer: 0, kasbon: 0 }, laku = new Map<string, { n: number; rp: number }>()
  for (const j of s) { cara[j.cara] += j.total; for (const x of j.isi) { const l = laku.get(x.nama) ?? { n: 0, rp: 0 }; laku.set(x.nama, { n: bulat(l.n + x.n), rp: l.rp + Math.round(x.n * x.harga) }) } }
  return { n: s.length, omzet, laba, adaModal, tanpaModal: tanpaModal.size, cara, laku: [...laku].map(([nama, v]) => ({ nama, ...v })).sort((a, b) => b.rp - a.rp) }
}
export function utang(js: Jual[], bs: Bayaran[]) {
  const o = new Map<string, { nama: string; n: number; sejak: number }>(), t = (nama: string, n: number, w: number) => { const k = kunciOrang(nama), x = o.get(k); if (!x) o.set(k, { nama: nama.trim(), n, sejak: w }); else { x.n += n; if (n > 0) x.sejak = Math.min(x.sejak, w) } }
  for (const j of js) if (!j.batal && j.cara === 'kasbon') t(j.pelanggan, j.total, j.t); for (const b of [...bs].sort((a, b) => a.n - b.n)) t(b.pelanggan, -b.n, b.t)
  return [...o.values()].filter(x => x.n !== 0).sort((a, b) => b.n - a.n)
}
export interface Toko { nama: string; alamat: string; telp: string; kaki: string; qris?: string; lebar: 32 | 48 }
/** Struk teks selebar kertas thermal: 32 huruf untuk 58 mm, 48 untuk 80 mm. */
export function struk(j: Jual, t: Toko): string {
  const W = t.lebar, tengah = (s: string) => lipat(s, W).map(x => ' '.repeat(Math.max(0, Math.floor((W - x.length) / 2))) + x), dua = (a: string, b: string) => { const s = W - b.length - 1; return a.length <= s ? [a.padEnd(s + 1) + b] : [...lipat(a, W), b.padStart(W)] }, garis = '-'.repeat(W), o: string[] = []
  if (t.nama) o.push(...tengah(t.nama.toUpperCase())); for (const x of [t.alamat, t.telp]) if (x) o.push(...tengah(x)); o.push(garis, ...dua(`No. ${j.no}`, `${tgl(ymd(new Date(j.t)), { day: '2-digit', month: '2-digit', year: '2-digit' })} ${jam(j.t)}`)); if (j.pelanggan) o.push(...lipat('Pelanggan: ' + j.pelanggan, W)); o.push(garis)
  for (const x of j.isi) { o.push(...lipat(x.nama, W)); o.push(...dua(`  ${num(x.n, 3)}${x.satuan ? ' ' + x.satuan : ''} x ${num(x.harga)}`, num(Math.round(x.n * x.harga)))) }
  o.push(garis); if (j.diskon) o.push(...dua('Subtotal', num(subtotal(j.isi))), ...dua('Diskon', '-' + num(j.diskon))); o.push(...dua('TOTAL', rp(j.total)))
  if (j.cara === 'tunai') o.push(...dua('Tunai', num(j.bayar)), ...dua('Kembali', num(j.bayar - j.total))); else o.push(...dua('Bayar', { qris: 'QRIS', transfer: 'Transfer', kasbon: 'KASBON' }[j.cara]))
  if (j.batal) o.push(...tengah('*** DIBATALKAN ***')); o.push(garis); if (t.kaki) o.push(...tengah(t.kaki)); return o.join('\n')
}
export function lipat(s: string, w: number) { const o: string[] = []; let l = ''; for (let k of s.split(/\s+/)) { while (k.length > w) { if (l) { o.push(l); l = '' } o.push(k.slice(0, w)); k = k.slice(w) } const n = l ? l + ' ' + k : k; if (n.length > w) { o.push(l); l = k } else l = n } if (l) o.push(l); return o }
/** Bilangan dari CSV: "1.500,5", "1500.5", "Rp 12.000" semuanya terbaca. */
export function angkaCsv(s: string) { s = s.replace(/[^\d.,-]/g, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replaceAll('.', '').replace(',', '.'); else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replaceAll(',', ''); else s = s.replace(',', '.'); return Number(s) || 0 }
/** Empat angka di belakang koma: "1.125" bisa terbaca seribu seratus dua puluh lima, "1.1250" tidak. */
export const pecahanCsv = (n: number) => (Number.isInteger(n) ? n : n.toFixed(4))
const tglCsv = (s: string) => { const m = s.match(/^(\d{4})-(\d\d)-(\d\d)/), d = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); return m ? m[0] : d ? `${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}` : undefined }
const KOL: [keyof Barang, RegExp][] = [['nama', /^(nama|barang|produk|item|name|product)/i], ['kode', /^(kode|barcode|sku|code)/i], ['jual', /(jual|^harga$|price)/i], ['modal', /(modal|beli|pokok|hpp|cost)/i], ['stok', /^(stok|stock|jumlah|qty|quantity)$/i], ['min', /(min)/i], ['satuan', /^(satuan|unit)/i], ['kat', /^(kategori|category)/i], ['lokasi', /^(lokasi|rak|location)/i], ['kedaluwarsa', /^(kedaluwarsa|kadaluarsa|kadaluwarsa|expir|exp$)/i], ['tanpaStok', /^hitung stok$/i]]
export function barangDariTabel(t: string[][], id: () => string): Barang[] {
  if (t.length < 2) return []; const h = t[0].map(x => x.trim()), ix = Object.fromEntries(KOL.map(([k, r]) => [k, h.findIndex(x => r.test(x))])) as Record<string, number>; if (ix.nama < 0) return []
  const v = (r: string[], k: string) => (ix[k] < 0 ? '' : (r[ix[k]] ?? '').trim().replace(/^'(?=[=+\-@])/, ''))
  return t.slice(1).filter(r => v(r, 'nama')).map(r => ({ id: id(), nama: v(r, 'nama'), kode: v(r, 'kode'), jual: Math.round(angkaCsv(v(r, 'jual'))), modal: Math.round(angkaCsv(v(r, 'modal'))), stok: angkaCsv(v(r, 'stok')), min: angkaCsv(v(r, 'min')), satuan: v(r, 'satuan') || 'pcs', kat: v(r, 'kat'), lokasi: v(r, 'lokasi'), ...(tglCsv(v(r, 'kedaluwarsa')) && { kedaluwarsa: tglCsv(v(r, 'kedaluwarsa')) }), ...(/^(tidak|no)/i.test(v(r, 'tanpaStok')) && { tanpaStok: true }) }))
}
