import { useEffect, useState } from 'react'
import { lama, useRute } from './lib/rekam-rute'
import { lamaRekam, useRekam } from './lib/rekam-suara'
import { cariAlat } from './catalog'
import { pergi } from './lib/router'
import { durasi, numT } from './lib/format'

/** Rekaman yang masih jalan selalu terlihat dari layar mana pun, supaya tidak ada GPS atau mikrofon yang menyala tanpa disadari. */
export function Berjalan({ rute }: { rute: string }) {
  const r = useRute(), s = useRekam(), [, tik] = useState(0), ada = !!r || !!s
  useEffect(() => { if (!ada) return; const id = setInterval(() => tik(x => x + 1), 1000); return () => clearInterval(id) }, [ada])
  const l = [r && { id: r.alat, teks: `${cariAlat(r.alat)?.nama ?? 'Rute'}${r.sejak ? '' : ' dijeda'}, ${numT(r.rute.jarak / 1000, 2)} km, ${durasi(lama(r) / 1000)}`, hidup: !!r.sejak }, s && { id: 'rekam', teks: `Merekam suara${s.jeda ? ' dijeda' : ''}, ${durasi(lamaRekam(s))}`, hidup: !s.jeda }].filter(x => !!x).filter(x => rute !== 'alat/' + x.id)
  return l.length ? <div className={'berjalan' + (rute.startsWith('alat/') ? '' : ' di-atas-tab')}>{l.map(x => <button type="button" key={x.id} onClick={() => pergi('alat/' + x.id)}><i className={x.hidup ? 'hidup' : ''} />{x.teks}</button>)}</div> : null
}
