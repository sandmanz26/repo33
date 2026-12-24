import { native } from './files'
/* Pengingat: di aplikasi Android/iOS memakai notifikasi lokal (tanpa server).
   Di browser tidak ada cara andal untuk itu, jadi layar terkait menawarkan ekspor kalender (.ics). */
export const bisaIngatkan = native
const idAngka = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2_000_000_000 }

export async function ingatkan(kunci: string, title: string, body: string, at: Date) {
  if (!native || at.getTime() < Date.now()) return false
  const { LocalNotifications: L } = await import('@capacitor/local-notifications')
  if ((await L.requestPermissions()).display !== 'granted') return false
  await L.schedule({ notifications: [{ id: idAngka(kunci), title, body, schedule: { at, allowWhileIdle: true } }] })
  return true
}
export async function batalIngatkan(kunci: string) {
  if (!native) return
  const { LocalNotifications: L } = await import('@capacitor/local-notifications')
  await L.cancel({ notifications: [{ id: idAngka(kunci) }] }).catch(() => {})
}

const esc = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n')
export function ics(ev: { uid: string; judul: string; tgl: string; ulang?: string; ket?: string; ingatHari?: number }[]) {
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Laci//ID', 'CALSCALE:GREGORIAN']
  for (const e of ev) {
    const d = e.tgl.replaceAll('-', '')
    l.push('BEGIN:VEVENT', `UID:${e.uid}@laci`, `DTSTAMP:${d}T000000Z`, `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${esc(e.judul)}`)
    if (e.ket) l.push(`DESCRIPTION:${esc(e.ket)}`)
    if (e.ulang) l.push(`RRULE:${e.ulang}`)
    if (e.ingatHari) l.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.judul)}`, `TRIGGER:-P${e.ingatHari}D`, 'END:VALARM')
    l.push('END:VEVENT')
  }
  return new Blob([[...l, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' })
}

export async function getar(kuat = false) {
  try { if (native) { const { Haptics, ImpactStyle } = await import('@capacitor/haptics'); await Haptics.impact({ style: kuat ? ImpactStyle.Heavy : ImpactStyle.Light }) } else navigator.vibrate?.(kuat ? 200 : 15) } catch { /* perangkat tanpa getar */ }
}
let lock: WakeLockSentinel | null = null
export async function layarMenyala(on: boolean) {
  try { if (on) lock = (await navigator.wakeLock?.request('screen')) ?? null; else { await lock?.release(); lock = null } } catch { /* tidak didukung */ }
}
