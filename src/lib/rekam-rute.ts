import { useSyncExternalStore } from 'react'
import { delVal, getVal, setVal } from './store'
import { native } from './files'
import { Hp, pantauLokasi } from './hp'
import { Rute, type Gerak, type Titik } from './geo'
import { layarMenyala } from './notif'

/* Satu perekam rute untuk semua alat (lari, catatan km, ukur lahan). Hidup di luar layar alat supaya tidak mati saat pengguna pindah layar.
   Di Android titiknya ditulis layanan native, jadi tetap terekam saat layar mati; di browser layarnya harus menyala. */
export interface Kerja { alat: string; rute: Rute; mulai: number; /** ms yang sudah lewat sebelum jeda terakhir */ lewat: number; sejak: number | null; kini: Titik | null; salah: string }
interface Simpanan { alat: string; gerak: Gerak; mulai: number; lewat: number; /** saat penghitung waktu terakhir dinyalakan, null kalau dijeda */ sejak: number | null; /** kapan simpanan ini ditulis */ t: number; jarak: number; waktuGerak: number; naik: number; puncak: number; titik: Titik[] }
let k: Kerja | null = null, henti = () => {}, baris = 0, simpanAkhir = 0, versi = 0
const dengar = new Set<() => void>(), siar = () => { versi++; dengar.forEach(f => f()) }
const simpan = () => { if (!k) return; const r = k.rute; simpanAkhir = Date.now(); setVal<Simpanan>('rute-aktif', { alat: k.alat, gerak: r.gerak, mulai: k.mulai, lewat: k.lewat, sejak: k.sejak, t: Date.now(), jarak: r.jarak, waktuGerak: r.waktuGerak, naik: r.naik, puncak: r.puncak, titik: [...r.titik] }) }
export const lama = (x: Pick<Kerja, 'lewat' | 'sejak'>) => x.lewat + (x.sejak ? Date.now() - x.sejak : 0)
const masuk = (p: Titik) => { if (!k || !k.sejak) return; k.kini = p; k.salah = ''; k.rute.tambah(p); if (Date.now() - simpanAkhir > 5000) simpan(); siar() }

export function bacaBaris(s: string): Titik | null { const [t, lat, lon, acc, alt, v] = s.split(','), n = Number; return acc === undefined || !isFinite(n(t) + n(lat) + n(lon)) ? null : { t: n(t), lat: n(lat), lon: n(lon), acc: n(acc), alt: alt ? n(alt) : undefined, v: v ? n(v) : undefined } }
async function sambung(lanjut: boolean) {
  henti(); if (!k) return
  if (!native) { layarMenyala(true, 'rute'); const h = pantauLokasi(masuk, e => { if (k) { k.salah = e; siar() } }); henti = () => { h(); layarMenyala(false, 'rute'); henti = () => {} }; return }
  if (!lanjut) baris = 0
  const id = setInterval(() => tarik().catch(() => {}), 1000); henti = () => { clearInterval(id); henti = () => {} }
}
let sibuk = false
async function tarik() {
  if (sibuk || !k?.sejak) return; sibuk = true
  try {
    const { baris: b } = await Hp.layananBaris({ dari: baris }); baris += b.length; for (const s of b) { const p = bacaBaris(s); if (p) masuk(p) }
    const st = await Hp.layananStatus(); if (st.jenis !== 'lokasi' && k?.sejak && (st.galat || Date.now() - k.sejak > 4000)) { k.salah = st.galat ?? ''; jedaRute() } // Dihentikan dari notifikasi atau oleh sistem.
  } finally { sibuk = false }
}
export async function mulaiRute(alat: string, gerak: Gerak, judul: string) {
  if (k) throw new Error(k.alat === alat ? 'Rekaman masih jalan.' : 'Masih ada rekaman rute di alat lain. Selesaikan dulu.')
  if (native) await Hp.layananMulai({ jenis: 'lokasi', judul })
  k = { alat, rute: new Rute(gerak), mulai: Date.now(), lewat: 0, sejak: Date.now(), kini: null, salah: '' }; simpan(); await sambung(false); siar()
}
export function jedaRute() { if (!k?.sejak) return; k.lewat = lama(k); k.sejak = null; k.rute.jeda(); henti(); if (native) Hp.layananHenti({ jenis: 'lokasi' }).catch(() => {}); simpan(); siar() }
export async function lanjutRute(judul: string) { if (!k || k.sejak) return; if (native) await Hp.layananMulai({ jenis: 'lokasi', judul, lanjut: false }); k.sejak = Date.now(); k.salah = ''; await sambung(false); siar() }
/** Menghentikan dan menyerahkan hasilnya. */
export async function selesaiRute() { if (!k) return null; if (native && k.sejak) await tarik().catch(() => {}); jedaRute(); const x = k; k = null; delVal('rute-aktif'); if (native) Hp.layananBuang({ jenis: 'lokasi' }).catch(() => {}); siar(); return x }

/** Aplikasi ditutup di tengah rekaman: yang sudah terekam dipulihkan. Kalau layanan Android masih jalan, rekamannya disambung. */
export async function pulihkanRute() {
  const s = getVal<Simpanan | null>('rute-aktif', null); if (!s || k) return
  const r = Object.assign(new Rute(s.gerak), { jarak: s.jarak, waktuGerak: s.waktuGerak, naik: s.naik, puncak: s.puncak, titik: s.titik }), sejak = s.sejak ?? null
  const st = native ? await Hp.layananStatus().catch(() => null) : null, jalan = st?.jenis === 'lokasi', akhir = s.titik.at(-1)?.t ?? 0
  k = { alat: s.alat, rute: r, mulai: s.mulai, lewat: s.lewat, sejak: null, kini: null, salah: jalan ? '' : 'Aplikasi sempat tertutup. Lanjutkan, atau selesaikan dengan yang sudah terekam.' }
  if (sejak) {
    // Layanan Android menulis titiknya sendiri, jadi berkasnya bisa lebih lengkap daripada simpanan terakhir, juga kalau layanannya sudah mati.
    r.sambung(); let ujung = s.t
    if (native) { const { baris: b } = await Hp.layananBaris({ dari: 0 }).catch(() => ({ baris: [] as string[] })); baris = b.length; for (const x of b) { const p = bacaBaris(x); if (p && p.t > akhir) { r.tambah(p); ujung = Math.max(ujung, p.t) } } }
    if (jalan) { k.sejak = sejak; await sambung(true) } else k.lewat += Math.max(0, ujung - sejak)
  }
  if (!jalan) { r.jeda(); simpan() }
  siar()
}
export const ruteKini = () => k
export function useRute(alat?: string) { useSyncExternalStore(f => { dengar.add(f); return () => void dengar.delete(f) }, () => versi); return k && (!alat || k.alat === alat) ? k : null }
