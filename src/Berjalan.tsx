import { useEffect, useRef, useState } from 'react'
import { lama, useRute } from './lib/rekam-rute'
import { lamaRekam, useRekam } from './lib/rekam-suara'
import { cariAlat } from './catalog'
import { pergi } from './lib/router'
import { durasi, numT } from './lib/format'
import { useStored } from './lib/store'
import { sisaTimer, type Timer } from './lib/timer'
import { audioCtx, bip } from './lib/audio'
import { getar } from './lib/notif'
import { kabar } from './ui/dialog'

/** Timer berbunyi di layar mana pun, bukan hanya saat alatnya terbuka. */
function useTimer() {
  const [t, setT] = useStored<Timer[]>('timer', []), kini = useRef(t); kini.current = t; const jalan = t.some(x => x.akhir && !x.bunyi)
  useEffect(() => { if (!jalan) return; const f = () => { const habis = kini.current.filter(x => x.akhir && !x.bunyi && sisaTimer(x) <= 0); if (!habis.length) return; setT(o => o.map(x => (habis.some(y => y.id === x.id) ? { ...x, bunyi: true } : x)))
    // Yang habisnya sudah lama, misalnya aplikasi baru dibuka lagi, cukup ditandai selesai tanpa berbunyi.
    const baru = habis.filter(x => sisaTimer(x) > -6e4); if (!baru.length) return; const s = audioCtx().currentTime; for (let i = 0; i < 8; i++) for (const j of [0, .18, .36]) bip(988, .13, .5, s + i * .95 + j); getar(true); kabar(`${baru.map(x => x.nama || `Timer ${durasi(x.lama / 1000)}`).join(', ')} selesai`) }, id = setInterval(f, 250); f(); return () => clearInterval(id) }, [jalan, setT])
  return t.filter(x => x.akhir && !x.bunyi).sort((a, b) => a.akhir! - b.akhir!)
}
/** Rekaman yang masih jalan selalu terlihat dari layar mana pun, supaya tidak ada GPS atau mikrofon yang menyala tanpa disadari. */
export function Berjalan({ rute }: { rute: string }) {
  const r = useRute(), s = useRekam(), t = useTimer(), [, tik] = useState(0), ada = !!r || !!s || t.length > 0
  useEffect(() => { if (!ada) return; const id = setInterval(() => tik(x => x + 1), 1000); return () => clearInterval(id) }, [ada])
  const l = [r && { id: r.alat, teks: `${cariAlat(r.alat)?.nama ?? 'Rute'}${r.sejak ? '' : ' dijeda'}, ${numT(r.rute.jarak / 1000, 2)} km, ${durasi(lama(r) / 1000)}`, hidup: !!r.sejak }, s && { id: 'rekam', teks: `Merekam suara${s.jeda ? ' dijeda' : ''}, ${durasi(lamaRekam(s))}`, hidup: !s.jeda }, t.length > 0 && { id: 'stopwatch', teks: `${t[0].nama || 'Timer'} ${durasi(Math.max(0, Math.ceil(sisaTimer(t[0]) / 1000)))}${t.length > 1 ? `, dan ${t.length - 1} lagi` : ''}`, hidup: true }].filter(x => !!x).filter(x => rute !== 'alat/' + x.id)
  return l.length ? <div className={'berjalan' + (rute.startsWith('alat/') ? '' : ' di-atas-tab')}>{l.map(x => <button type="button" key={x.id} onClick={() => pergi('alat/' + x.id)}><i className={x.hidup ? 'hidup' : ''} />{x.teks}</button>)}</div> : null
}
