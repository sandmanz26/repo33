const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
export const num = (n: number, d = 0) => (d ? new Intl.NumberFormat('id-ID', { maximumFractionDigits: d }).format(n) : nf.format(Math.round(n)))
/** Desimalnya selalu tampil (5,0), supaya angka yang berubah tiap detik tidak melompat-lompat lebarnya. */
export const numT = (n: number, d: number) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
export const rp = (n: number) => (n < 0 ? '−' : '') + 'Rp' + nf.format(Math.abs(Math.round(n)))
export function rpShort(n: number) {
  const a = Math.abs(n), s = n < 0 ? '−' : ''
  if (a >= 1e9) return `${s}Rp${num(a / 1e9, 1)} M`
  if (a >= 1e6) return `${s}Rp${num(a / 1e6, 1)} jt`
  if (a >= 1e3) return `${s}Rp${num(a / 1e3)} rb`
  return rp(n)
}
export const bytes = (n: number) => (n >= 1048576 ? `${num(n / 1048576, 1)} MB` : n >= 1024 ? `${num(n / 1024)} KB` : `${n} B`)

/* Tanggal selalu dipakai sebagai string lokal YYYY-MM-DD. toISOString() memakai UTC dan akan
   salah hari bagi pengguna WIB sebelum jam 7 pagi. */
const p2 = (n: number) => String(n).padStart(2, '0')
export const ymd = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const dari = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) }
export const geser = (s: string, n: number) => { const d = dari(s); d.setDate(d.getDate() + n); return ymd(d) }
export const selisih = (a: string, b: string) => Math.round((dari(b).getTime() - dari(a).getTime()) / 864e5)
export const tgl = (s: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => dari(s).toLocaleDateString('id-ID', o)
export const jam = (t: number) => { const d = new Date(t); return `${p2(d.getHours())}.${p2(d.getMinutes())}` }
export const stamp = () => { const d = new Date(); return `${ymd(d).replaceAll('-', '')}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}` }
export const durasi = (s: number) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), d = s % 60; return h ? `${h}:${p2(m)}:${p2(d)}` : `${m}:${p2(d)}` }
/** Tambah n bulan tanpa meloncat: 31 Jan + 1 bulan = 28/29 Feb. */
export function tambahBulan(s: string, n: number, hariAsli = dari(s).getDate()) {
  const d = dari(s); const t = new Date(d.getFullYear(), d.getMonth() + n, 1)
  t.setDate(Math.min(hariAsli, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()))
  return ymd(t)
}

export function terbilang(n: number): string {
  n = Math.floor(Math.abs(n))
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']
  const f = (n: number): string =>
    n < 12 ? s[n] : n < 20 ? `${f(n - 10)} belas` : n < 100 ? `${f(Math.floor(n / 10))} puluh ${f(n % 10)}` : n < 200 ? `seratus ${f(n - 100)}`
    : n < 1e3 ? `${f(Math.floor(n / 100))} ratus ${f(n % 100)}` : n < 2e3 ? `seribu ${f(n - 1e3)}` : n < 1e6 ? `${f(Math.floor(n / 1e3))} ribu ${f(n % 1e3)}`
    : n < 1e9 ? `${f(Math.floor(n / 1e6))} juta ${f(n % 1e6)}` : n < 1e12 ? `${f(Math.floor(n / 1e9))} miliar ${f(n % 1e9)}` : `${f(Math.floor(n / 1e12))} triliun ${f(n % 1e12)}`
  return n === 0 ? 'nol' : f(n).replace(/\s+/g, ' ').trim()
}

/* Sel yang diawali = + - @ bisa dijalankan sebagai rumus oleh Excel, jadi diberi tanda petik. */
export const csv = (rows: (string | number)[][]) =>
  '\ufeff' + rows.map(r => r.map(c => { let s = String(c); if (typeof c === 'string' && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s }).join(',')).join('\r\n')

export const berkasCsv = (rows: (string | number)[][]) => new Blob([csv(rows)], { type: 'text/csv' })

export function parseTabel(t: string): string[][] {
  t = t.replace(/^\ufeff/, '')
  const first = t.split('\n')[0]
  const sep = first.includes('\t') ? '\t' : first.split(';').length > first.split(',').length ? ';' : ','
  const rows: string[][] = [[]]; let cell = '', q = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"' && cell === '') q = true
    else if (c === sep) { rows.at(-1)!.push(cell); cell = '' }
    else if (c === '\n') { rows.at(-1)!.push(cell.replace(/\r$/, '')); cell = ''; rows.push([]) }
    else cell += c
  }
  rows.at(-1)!.push(cell.replace(/\r$/, ''))
  // Tanda petik pengaman rumus yang ditambahkan csv() dilepas lagi saat dibaca balik.
  return rows.map(r => r.map(c => c.trim().replace(/^'(?=[=+\-@])/, ''))).filter(r => r.some(Boolean))
}
