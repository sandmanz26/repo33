import { native } from './files'
/* Pengingat: di aplikasi Android/iOS memakai notifikasi lokal (tanpa server).
   Di browser tidak ada cara andal untuk itu, jadi layar terkait menawarkan ekspor kalender (.ics). */
export const bisaIngatkan = native
const idAngka = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2_000_000_000 }

export async function ingatkan(kunci: string, title: string, body: string, at: Date) {
  if (!native || at.getTime() < Date.now()) return false
  const { LocalNotifications: L } = await import('@capacitor/local-notifications')
  if ((await L.requestPermissions()).display !== 'granted') return false
  await L.schedule({ notifications: [{ id: idAngka(kunci), title, body, isExactNotification: false, schedule: { at, allowWhileIdle: true } }] })
  return true
}
export async function batalIngatkan(kunci: string) {
  if (!native) return
  const { LocalNotifications: L } = await import('@capacitor/local-notifications')
  await L.cancel({ notifications: [{ id: idAngka(kunci) }] }).catch(() => {})
}

/** Pengingat mingguan yang berulang, satu jadwal per hari. */
export async function ingatkanRutin(kunci: string, title: string, body: string, hari: number[], jam?: string) {
  if (!native) return false
  const { LocalNotifications: L } = await import('@capacitor/local-notifications'), id = (h: number) => idAngka(`${kunci}#${h}`)
  await L.cancel({ notifications: [0, 1, 2, 3, 4, 5, 6].map(h => ({ id: id(h) })) }).catch(() => {})
  if (!jam || !hari.length) return true
  if ((await L.requestPermissions()).display !== 'granted') return false
  const [hour, minute] = jam.split(':').map(Number)
  await L.schedule({ notifications: hari.map(h => ({ id: id(h), title, body, isExactNotification: false, schedule: { on: { weekday: h + 1, hour, minute }, allowWhileIdle: true } })) })
  return true
}

const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n')
export function ics(ev: { uid: string; judul: string; tgl: string; ulang?: string; ket?: string; ingatHari?: number; jam?: string }[]) {
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Laci//ID', 'CALSCALE:GREGORIAN']
  for (const e of ev) {
    const d = e.tgl.replaceAll('-', '')
    l.push('BEGIN:VEVENT', `UID:${e.uid}@laci`, `DTSTAMP:${d}T000000Z`, e.jam ? `DTSTART:${d}T${e.jam.replace(':', '')}00` : `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${esc(e.judul)}`)
    if (e.ket) l.push(`DESCRIPTION:${esc(e.ket)}`)
    if (e.ulang) l.push(`RRULE:${e.ulang}`)
    if (e.jam) l.push('DURATION:PT10M', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.judul)}`, 'TRIGGER:PT0S', 'END:VALARM')
    if (e.ingatHari) l.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.judul)}`, `TRIGGER:-P${e.ingatHari}D`, 'END:VALARM')
    l.push('END:VEVENT')
  }
  return new Blob([[...l, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' })
}

export async function getar(kuat = false) {
  try { if (native) { const { Haptics, ImpactStyle } = await import('@capacitor/haptics'); await Haptics.impact({ style: kuat ? ImpactStyle.Heavy : ImpactStyle.Light }) } else navigator.vibrate?.(kuat ? 200 : 15) } catch { /* perangkat tanpa getar */ }
}
let lock: WakeLockSentinel | null = null
/** Siapa saja yang butuh layar menyala. Rekaman rute atau suara tetap memegangnya walau alat lain selesai. */
const butuh = new Set<string>()
const minta = async () => { if (lock && !lock.released) return; try { const l = (await navigator.wakeLock?.request('screen')) ?? null; if (butuh.size && (!lock || lock.released)) lock = l; else await l?.release() } catch { /* tidak didukung */ } }
export async function layarMenyala(on: boolean, siapa = 'alat') {
  if (on) { butuh.add(siapa); return minta() }
  butuh.delete(siapa); if (butuh.size) return
  const l = lock; lock = null; await l?.release().catch(() => {})
}
// Sistem melepas kunci ini setiap kali aplikasi ke latar belakang.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (butuh.size && !document.hidden) minta() })
