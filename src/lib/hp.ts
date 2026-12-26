import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import { native } from './files'
import type { Titik } from './geo'

/* Jembatan ke perangkat keras. Di aplikasi Android memakai plugin sendiri (android/.../PluginHp.java); di browser memakai yang tersedia di web. */
type Jenis = 'lokasi' | 'rekam' | 'putar'
interface PluginHp {
  info(): Promise<{ cahaya: boolean; tekanan: boolean; magnet: boolean; sidikJari: boolean }>
  sensorMulai(o: { jenis: 'cahaya' | 'tekanan' | 'magnet' }): Promise<void>; sensorHenti(): Promise<void>
  kecerahan(o: { nilai: number }): Promise<void>; senter(o: { on: boolean }): Promise<void>
  layananMulai(o: { jenis: Jenis; judul: string; lanjut?: boolean }): Promise<void>; layananHenti(o: { jenis?: Jenis }): Promise<void>
  layananStatus(): Promise<{ jenis: Jenis | null; mulai: number; galat: string | null }>; layananBaris(o: { jenis?: Jenis; dari: number }): Promise<{ baris: string[] }>; layananBuang(o: { jenis: Jenis }): Promise<void>
  rekamanBerkas(): Promise<{ ada: boolean; path: string }>
  bioAda(o: { nama: string }): Promise<{ bisa: boolean; ada: boolean }>; bioSimpan(o: { nama: string; data: string; judul: string }): Promise<void>; bioBuka(o: { nama: string; judul: string }): Promise<{ data: string }>; bioHapus(o: { nama: string }): Promise<void>
  addListener(n: 'bagikan', f: (d: { berkas: { path: string; nama: string; tipe: string }[]; gagal: number; teks?: string | null }) => void): Promise<PluginListenerHandle>
  addListener(n: 'pintasan', f: (d: { alat: string }) => void): Promise<PluginListenerHandle>
  addListener(n: string, f: (d: never) => void): Promise<PluginListenerHandle>
}
export const Hp = registerPlugin<PluginHp>('Hp')
export const ambilBerkasLokal = async (path: string, nama: string, tipe: string) => new File([await (await fetch(Capacitor.convertFileSrc(path))).blob()], nama, { type: tipe })

/** Layar diterangkan (1), digelapkan (0), atau kembali mengikuti HP (-1). Browser tidak bisa mengaturnya. */
export const kecerahan = (nilai: number) => { if (native) Hp.kecerahan({ nilai }).catch(() => {}) }

/* ---- Lokasi ---- */
const PESAN: Record<number, string> = { 1: 'Lokasi belum diizinkan. Buka izin aplikasi ini di pengaturan HP, lalu izinkan Lokasi.', 2: 'Lokasi tidak ditemukan. Nyalakan GPS dan coba di tempat yang lebih terbuka.', 3: 'GPS belum menangkap sinyal. Coba di dekat jendela atau di luar ruangan.' }
const keTitik = (p: GeolocationPosition): Titik => ({ t: p.timestamp, lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude ?? undefined, v: p.coords.speed ?? undefined })
export function pantauLokasi(on: (p: Titik) => void, gagal: (pesan: string) => void) {
  if (!navigator.geolocation) { gagal('Perangkat ini tidak punya lokasi.'); return () => {} }
  const id = navigator.geolocation.watchPosition(p => on(keTitik(p)), e => gagal(PESAN[e.code] ?? e.message), { enableHighAccuracy: true, maximumAge: 1000, timeout: 30_000 })
  return () => navigator.geolocation.clearWatch(id)
}
/** Menunggu sampai cukup teliti, paling lama `tunggu` detik, lalu memakai bacaan terbaik. */
export const posisi = (cukup = 20, tunggu = 12) => new Promise<Titik>((ok, no) => {
  let baik: Titik | null = null, beres = false, henti = () => {}
  const selesai = (e?: string) => { if (beres) return; beres = true; clearTimeout(id); henti(); if (baik) ok(baik); else no(new Error(e ?? PESAN[3])) }
  const id = setTimeout(() => selesai(), tunggu * 1000)
  henti = pantauLokasi(p => { if (!baik || p.acc < baik.acc) baik = p; if (p.acc <= cukup) selesai() }, e => selesai(e)); if (beres) henti()
})
export function useLokasi(aktif = true) {
  const [p, setP] = useState<Titik | null>(null), [salah, setSalah] = useState('')
  useEffect(() => { if (!aktif) return; setSalah(''); return pantauLokasi(x => { setP(x); setSalah('') }, e => setSalah(e)) }, [aktif])
  return { p, salah }
}

/* ---- Gerak dan arah ---- */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
type Izin = { requestPermission?: () => Promise<string> }
/** iOS hanya memberi izin kalau diminta dari ketukan. */
export async function izinGerak() {
  if (!IOS) return true
  try { for (const E of [globalThis.DeviceMotionEvent, globalThis.DeviceOrientationEvent] as unknown as Izin[]) if (E?.requestPermission && (await E.requestPermission()) !== 'granted') return false; return true } catch { return false }
}
export const perluIzinGerak = IOS
/** Gravitasi, m/s². z positif saat HP telentang, y positif saat berdiri. */
export function pantauGravitasi(on: (x: number, y: number, z: number) => void) {
  let g: number[] | null = null; const s = IOS ? -1 : 1
  const f = (e: DeviceMotionEvent) => { const a = e.accelerationIncludingGravity; if (a?.x == null || a.y == null || a.z == null) return; const b = [a.x * s, a.y * s, a.z * s]; if (Math.abs(Math.hypot(...b) - 9.81) > 2.5) return; const h: number[] = g ? g.map((v, i) => v + .15 * (b[i] - v)) : b; g = h; on(h[0], h[1], h[2]) }
  addEventListener('devicemotion', f); return () => removeEventListener('devicemotion', f)
}
const rad = Math.PI / 180, bulat = (d: number) => (d + 360) % 360
/** Arah sisi atas HP dan arah yang dilihat kamera belakang, dari sudut orientasi W3C. Benar juga saat HP miring. */
export function arahDariSudut(alpha: number, beta: number, gamma: number) {
  const [sa, ca, sb, cb, sg, cg] = [Math.sin(alpha * rad), Math.cos(alpha * rad), Math.sin(beta * rad), Math.cos(beta * rad), Math.sin(gamma * rad), Math.cos(gamma * rad)]
  return { atas: bulat(Math.atan2(-sa * cb, ca * cb) / rad), kamera: bulat(Math.atan2(-(cg * sa * sb + ca * sg), -(sa * sg - ca * cg * sb)) / rad), tinggiKamera: Math.asin(Math.max(-1, Math.min(1, -cb * cg))) / rad, datar: Math.acos(Math.max(-1, Math.min(1, cb * cg))) / rad < 50 }
}
export interface Kompas { /** derajat dari utara magnetik */ arah: number; kamera: number; tinggiKamera: number; datar: boolean; akurasi?: number }
export function pantauKompas(on: (k: Kompas) => void) {
  const f = (e: DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number }) => {
    if (e.beta == null || e.gamma == null) return
    const w = e.webkitCompassHeading; if (w === undefined && (!e.absolute || e.alpha == null)) return
    const a = arahDariSudut(w !== undefined ? 360 - w : e.alpha!, e.beta, e.gamma); on({ arah: a.datar ? a.atas : a.kamera, kamera: a.kamera, tinggiKamera: a.tinggiKamera, datar: a.datar, akurasi: e.webkitCompassAccuracy })
  }
  const n = 'ondeviceorientationabsolute' in globalThis ? 'deviceorientationabsolute' : 'deviceorientation'
  addEventListener(n as 'deviceorientation', f); return () => removeEventListener(n as 'deviceorientation', f)
}
/** Rata-rata bergerak untuk sudut: 359° dan 1° menghasilkan 0°, bukan 180°. */
export const halusSudut = (lama: number, baru: number, k: number) => bulat(lama + k * (((baru - lama + 540) % 360) - 180))
/** null: menunggu. false: HP tidak punya kompas. */
export function useKompas(aktif = true) {
  const [k, setK] = useState<Kompas | null | false>(null), r = useRef<Kompas | null>(null)
  useEffect(() => {
    if (!aktif) return; r.current = null; setK(null)
    const id = setTimeout(() => { if (!r.current) setK(false) }, 2500); let raf = 0
    const henti = pantauKompas(x => { const l = r.current; r.current = l && l.datar === x.datar ? { ...x, arah: halusSudut(l.arah, x.arah, .25), kamera: halusSudut(l.kamera, x.kamera, .25), tinggiKamera: l.tinggiKamera + .25 * (x.tinggiKamera - l.tinggiKamera) } : x; raf ||= requestAnimationFrame(() => { raf = 0; setK(r.current) }) })
    return () => { clearTimeout(id); cancelAnimationFrame(raf); henti() }
  }, [aktif])
  return k
}

/* ---- Mikrofon tanpa pengolahan: pengatur suara otomatis akan merusak hasil ukur. ---- */
export async function mikrofonMentah(on: (b: Float32Array, rate: number) => void, ukuran = 2048, rate?: number) {
  let s: MediaStream; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }) } catch { throw new Error('Mikrofon tidak diizinkan. Buka izin mikrofon untuk aplikasi ini.') }
  let c = new AudioContext(rate ? { sampleRate: rate } : undefined), src: MediaStreamAudioSourceNode; try { src = c.createMediaStreamSource(s) } catch { c.close(); c = new AudioContext(); src = c.createMediaStreamSource(s) } // Sebagian browser menolak laju yang berbeda dari mikrofonnya.
  await c.resume()
  const kode = `registerProcessor('k', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(${ukuran}); this.i = 0 } process(a) { const x = a[0][0]; if (x) for (let j = 0; j < x.length; j++) { this.b[this.i++] = x[j]; if (this.i === ${ukuran}) { this.port.postMessage(this.b.slice()); this.i = 0 } } return true } })`
  const u = URL.createObjectURL(new Blob([kode], { type: 'text/javascript' })); await c.audioWorklet.addModule(u); URL.revokeObjectURL(u)
  const w = new AudioWorkletNode(c, 'k', { numberOfInputs: 1, numberOfOutputs: 1 }); w.port.onmessage = e => on(e.data, c.sampleRate); const g = c.createGain(); g.gain.value = 0; src.connect(w).connect(g).connect(c.destination) // Node yang tidak tersambung ke keluaran tidak dijalankan.
  return { stream: s, ctx: c, henti: () => { w.port.onmessage = null; s.getTracks().forEach(t => t.stop()); c.close().catch(() => {}) } }
}
