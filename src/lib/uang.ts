/* ---------- PPh 21 & BPJS ----------
   TER: PP 58/2023 Lampiran A–C (batas dalam ribuan rupiah, tarif dalam basis poin).
   Tarif Pasal 17: UU 7/2021 (HPP). Biaya jabatan: PMK 168/2023 Pasal 10. */
type Baris = [number | null, number][]
export const TER: Record<'A' | 'B' | 'C', Baris> = {"A":[[5400,0],[5650,25],[5950,50],[6300,75],[6750,100],[7500,125],[8550,150],[9650,175],[10050,200],[10350,225],[10700,250],[11050,300],[11600,350],[12500,400],[13750,500],[15100,600],[16950,700],[19750,800],[24150,900],[26450,1000],[28000,1100],[30050,1200],[32400,1300],[35400,1400],[39100,1500],[43850,1600],[47800,1700],[51400,1800],[56300,1900],[62200,2000],[68600,2100],[77500,2200],[89000,2300],[103000,2400],[125000,2500],[157000,2600],[206000,2700],[337000,2800],[454000,2900],[550000,3000],[695000,3100],[910000,3200],[1400000,3300],[null,3400]],"B":[[6200,0],[6500,25],[6850,50],[7300,75],[9200,100],[10750,150],[11250,200],[11600,250],[12600,300],[13600,400],[14950,500],[16400,600],[18450,700],[21850,800],[26000,900],[27700,1000],[29350,1100],[31450,1200],[33950,1300],[37100,1400],[41100,1500],[45800,1600],[49500,1700],[53800,1800],[58500,1900],[64000,2000],[71000,2100],[80000,2200],[93000,2300],[109000,2400],[129000,2500],[163000,2600],[211000,2700],[374000,2800],[459000,2900],[555000,3000],[704000,3100],[957000,3200],[1405000,3300],[null,3400]],"C":[[6600,0],[6950,25],[7350,50],[7800,75],[8850,100],[9800,125],[10950,150],[11200,175],[12050,200],[12950,300],[14150,400],[15550,500],[17050,600],[19500,700],[22700,800],[26600,900],[28100,1000],[30100,1100],[32600,1200],[35400,1300],[38900,1400],[43000,1500],[47400,1600],[51200,1700],[55800,1800],[60400,1900],[66700,2000],[74500,2100],[83200,2200],[95600,2300],[110000,2400],[134000,2500],[169000,2600],[221000,2700],[390000,2800],[463000,2900],[561000,3000],[709000,3100],[965000,3200],[1419000,3300],[null,3400]]}
export const STATUS = ['TK/0', 'TK/1', 'TK/2', 'TK/3', 'K/0', 'K/1', 'K/2', 'K/3'] as const
export type Status = (typeof STATUS)[number]
export const ptkp = (s: Status) => 54e6 + (s.startsWith('K') ? 4.5e6 : 0) + Number(s.at(-1)) * 4.5e6
export const kategoriTer = (s: Status): 'A' | 'B' | 'C' => (['TK/0', 'TK/1', 'K/0'].includes(s) ? 'A' : s === 'K/3' ? 'C' : 'B')
export const tarifTer = (bruto: number, s: Status) => TER[kategoriTer(s)].find(([b]) => b === null || bruto <= b * 1000)![1] / 1e4
export function pasal17(pkp: number) {
  let sisa = Math.floor(Math.max(0, pkp) / 1000) * 1000, pajak = 0
  for (const [lebar, t] of [[60e6, .05], [190e6, .15], [250e6, .25], [4.5e9, .3], [Infinity, .35]]) { const x = Math.min(sisa, lebar); pajak += x * t; sisa -= x; if (sisa <= 0) break }
  return Math.round(pajak)
}
export const BATAS = { kesehatan: 12_000_000, jp: 11_086_300, jpSejak: 'Maret 2026' }
export interface Gaji { gaji: number; tunjangan: number; thr: number; status: Status; bpjs: boolean; jp: boolean; batasJp: number }
export function hitungGaji(g: Gaji) {
  const upah = g.gaji + g.tunjangan
  const kes = g.bpjs ? Math.min(upah, BATAS.kesehatan) : 0, tk = g.bpjs ? upah : 0, jpD = g.bpjs && g.jp ? Math.min(upah, g.batasJp) : 0
  const pot = { kesehatan: kes * .01, jht: tk * .02, jp: jpD * .01 }
  // Premi yang dibayar perusahaan dan ikut jadi penghasilan bruto kena pajak: BPJS Kesehatan 4%, JKK 0,24%, JKM 0,3%.
  const premi = Math.round(kes * .04 + tk * .0054)
  const perusahaan = { kesehatan: kes * .04, jht: tk * .037, jp: jpD * .02, jkkjkm: tk * .0054 }
  const bruto = upah + premi
  const pajakBiasa = Math.floor(bruto * tarifTer(bruto, g.status))
  const pajakThr = g.thr ? Math.floor((bruto + g.thr) * tarifTer(bruto + g.thr, g.status)) : pajakBiasa
  const setahun = bruto * 12 + g.thr
  const biayaJabatan = Math.min(setahun * .05, 6e6)
  const neto = setahun - biayaJabatan - (pot.jht + pot.jp) * 12
  const pkp = Math.max(0, neto - ptkp(g.status))
  const pajakTahun = pasal17(pkp)
  // THR dianggap dibayar bukan di Desember: 10 bulan biasa + 1 bulan THR, sisanya dihitung ulang di Desember.
  const dibayar = pajakBiasa * (g.thr ? 10 : 11) + (g.thr ? pajakThr : 0)
  const potongan = pot.kesehatan + pot.jht + pot.jp
  return { upah, premi, bruto, pot, potongan, perusahaan, tarif: tarifTer(bruto, g.status), pajakBiasa, bersih: Math.round(upah - potongan - pajakBiasa),
    pajakThr, bersihThr: Math.round(upah + g.thr - potongan - pajakThr), setahun, biayaJabatan, neto, pkp, pajakTahun, pajakDes: pajakTahun - dibayar, bersihDes: Math.round(upah - potongan - (pajakTahun - dibayar)) }
}

/* ---------- KPR / cicilan ---------- */
export interface Kpr { pokok: number; tahun: number; tahap: { bulan: number; bunga: number }[]; ekstra: number }
export interface BarisKpr { bulan: number; cicilan: number; bunga: number; pokok: number; sisa: number; rate: number }
export const anuitas = (p: number, r: number, n: number) => (r === 0 ? p / n : (p * r) / (1 - (1 + r) ** -n))
/** Bunga bertahap: cicilan dihitung ulang dari sisa pokok & sisa tenor tiap kali bunga berganti. */
export function jadwal(k: Kpr): BarisKpr[] {
  const N = Math.round(k.tahun * 12), out: BarisKpr[] = []
  let sisa = k.pokok, m = 0
  for (let t = 0; t < k.tahap.length && m < N && sisa > .5; t++) {
    const r = k.tahap[t].bunga / 1200, akhir = t === k.tahap.length - 1 ? N : Math.min(N, m + k.tahap[t].bulan)
    const c = anuitas(sisa, r, N - m)
    while (m < akhir && sisa > .5) {
      const b = sisa * r; let p = c - b + k.ekstra; if (p > sisa || m === N - 1) p = sisa
      sisa -= p; m++
      out.push({ bulan: m, cicilan: b + p, bunga: b, pokok: p, sisa, rate: k.tahap[t].bunga })
    }
  }
  return out
}
/** Bunga flat → bunga efektif setahun (bisection atas rumus anuitas). */
export function flatKeEfektif(flat: number, bulan: number) {
  const c = 1 / bulan + flat / 1200
  let lo = 0, hi = 1
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; anuitas(1, m, bulan) < c ? (lo = m) : (hi = m) }
  return lo * 1200
}

/* ---------- Patungan ---------- */
export interface Belanja { id: string; apa: string; jumlah: number; bayar: string; bagi: Record<string, number>; tgl: string }
/** bagi = bobot tiap orang. Sisa pembulatan dibagikan satu rupiah per orang supaya total selalu pas. */
export function porsi(b: Pick<Belanja, 'jumlah' | 'bagi'>) {
  const e = Object.entries(b.bagi).filter(([, w]) => w > 0), tot = e.reduce((a, [, w]) => a + w, 0)
  if (!tot) return {} as Record<string, number>
  const r = e.map(([k, w]) => [k, Math.floor((b.jumlah * w) / tot)] as [string, number])
  let s = Math.round(b.jumlah) - r.reduce((a, [, v]) => a + v, 0)
  for (let i = 0; s > 0; i = (i + 1) % r.length, s--) r[i][1]++
  return Object.fromEntries(r)
}
export function saldo(orang: string[], belanja: Belanja[], lunas: { dari: string; ke: string; jumlah: number }[] = []) {
  const s: Record<string, number> = Object.fromEntries(orang.map(o => [o, 0]))
  for (const b of belanja) { s[b.bayar] = (s[b.bayar] ?? 0) + Math.round(b.jumlah); for (const [k, v] of Object.entries(porsi(b))) s[k] = (s[k] ?? 0) - v }
  for (const l of lunas) { s[l.dari] = (s[l.dari] ?? 0) + l.jumlah; s[l.ke] = (s[l.ke] ?? 0) - l.jumlah }
  return s
}
export function transferMinimal(s: Record<string, number>) {
  const minus = Object.entries(s).filter(([, v]) => v < 0).map(([k, v]) => ({ k, v: -v })), plus = Object.entries(s).filter(([, v]) => v > 0).map(([k, v]) => ({ k, v }))
  const out: { dari: string; ke: string; jumlah: number }[] = []
  // Pasangan yang jumlahnya persis sama diselesaikan dulu, lalu yang terbesar ketemu yang terbesar.
  for (const m of minus) { const p = plus.find(p => p.v === m.v && p.v > 0); if (p) { out.push({ dari: m.k, ke: p.k, jumlah: m.v }); m.v = p.v = 0 } }
  for (;;) {
    const m = minus.reduce((a, b) => (b.v > a.v ? b : a), { k: '', v: 0 }), p = plus.reduce((a, b) => (b.v > a.v ? b : a), { k: '', v: 0 })
    if (!m.v || !p.v) return out
    const j = Math.min(m.v, p.v); out.push({ dari: m.k, ke: p.k, jumlah: j }); m.v -= j; p.v -= j
  }
}

/* ---------- Langganan ---------- */
import { dari, geser, tambahBulan, ymd } from './format'
export type Siklus = 'minggu' | 'bulan' | '3bulan' | 'tahun'
export interface Langganan { id: string; nama: string; harga: number; siklus: Siklus; mulai: string; aktif: boolean; coba?: boolean }
export const perBulan = (l: Pick<Langganan, 'harga' | 'siklus'>) => l.harga * { minggu: 52 / 12, bulan: 1, '3bulan': 1 / 3, tahun: 1 / 12 }[l.siklus]
/** Masa coba punya satu tanggal habis dan tidak berulang; langganan biasa berulang. */
export const jatuhTempo = (l: Pick<Langganan, 'siklus' | 'mulai' | 'coba'>, hari = ymd()) => (l.coba ? l.mulai : tagihanBerikut(l, hari))
export function tagihanBerikut(l: Pick<Langganan, 'siklus' | 'mulai'>, hari = ymd()) {
  if (l.mulai >= hari) return l.mulai
  if (l.siklus === 'minggu') { const n = Math.ceil((dari(hari).getTime() - dari(l.mulai).getTime()) / 6048e5 - 1e-3); let t = geser(l.mulai, n * 7); while (t < hari) t = geser(t, 7); return t }
  const step = { bulan: 1, '3bulan': 3, tahun: 12 }[l.siklus], hr = dari(l.mulai).getDate()
  for (let i = 1; ; i++) { const t = tambahBulan(l.mulai, i * step, hr); if (t >= hari) return t }
}

/* ---------- Catatan keuangan ---------- */
export interface Trx { id: string; t: 'keluar' | 'masuk' | 'pindah'; n: number; kat: string; ket: string; tgl: string; /** dompet */ d?: string; /** dompet tujuan, khusus pindah */ ke?: string }
export interface Dompet { nama: string; awal: number }
export interface Rutin { id: string; t: 'keluar' | 'masuk'; n: number; kat: string; ket: string; d?: string; hari: number; /** tanggal terakhir yang sudah dicatat */ terakhir: string }
/** Jatah hari ini dari kategori yang punya anggaran: sisa sampai kemarin dibagi sisa hari, dikurangi belanja hari ini.
    Pengeluaran tanpa anggaran tidak ikut mengurangi, karena memang tidak pernah direncanakan di situ. */
export function jatahHarian(trx: Trx[], batas: Record<string, number>, hari = ymd()) {
  const bln = hari.slice(0, 7), d = dari(hari), sisaHari = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1
  const kat = Object.keys(batas).filter(k => batas[k] > 0), pakai = (k: string, f: (t: string) => boolean) => trx.reduce((a, x) => (x.t === 'keluar' && x.kat === k && x.tgl.startsWith(bln) && f(x.tgl) ? a + x.n : a), 0)
  const awal = kat.reduce((a, k) => a + Math.max(0, batas[k] - pakai(k, t => t < hari)), 0), hariIni = kat.reduce((a, k) => a + pakai(k, t => t === hari), 0), jatah = Math.floor(awal / sisaHari)
  return { jatah, terpakai: hariIni, sisa: Math.max(0, jatah - hariIni), lewat: Math.max(0, hariIni - jatah) }
}
export function saldoDompet(ds: Dompet[], trx: Trx[]) {
  const s: Record<string, number> = Object.fromEntries(ds.map(d => [d.nama, d.awal]))
  for (const x of trx) { if (x.d !== undefined && x.d in s) s[x.d] += x.t === 'masuk' ? x.n : -x.n; if (x.t === 'pindah' && x.ke !== undefined && x.ke in s) s[x.ke] += x.n }
  return s
}
/** Transaksi rutin yang sudah waktunya dicatat, termasuk bulan-bulan yang terlewat selama aplikasi tidak dibuka. */
export function catatRutin(rs: Rutin[], hari = ymd()): { trx: Omit<Trx, 'id'>[]; rutin: Rutin[] } {
  const trx: Omit<Trx, 'id'>[] = []
  const rutin = rs.map(r => {
    let akhir = r.terakhir
    for (let i = 0; i < 36; i++) { const t = tambahBulan(akhir, 1, r.hari); if (t > hari) break; trx.push({ t: r.t, n: r.n, kat: r.kat, ket: r.ket, d: r.d, tgl: t }); akhir = t }
    return akhir === r.terakhir ? r : { ...r, terakhir: akhir }
  })
  return { trx, rutin }
}
