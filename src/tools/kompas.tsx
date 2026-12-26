import { useEffect, useRef, useState } from 'react'
import { Btn, Catatan, Kosong } from '../ui/kit'
import { Compass } from '@phosphor-icons/react'
import { izinGerak, perluIzinGerak, useKompas } from '../lib/hp'
import { mataAngin } from '../lib/geo'
import { getar, layarMenyala } from '../lib/notif'

export default function Kompas() {
  const [izin, setIzin] = useState(!perluIzinGerak), k = useKompas(izin), tepat = useRef(false), a = k ? Math.round(k.arah) % 360 : 0
  useEffect(() => { layarMenyala(true, 'kompas'); return () => { layarMenyala(false, 'kompas') } }, [])
  useEffect(() => { const t = !!k && a % 90 < 2; if (t && !tepat.current) getar(); tepat.current = t }, [a, k])
  if (!izin) return <Kosong ikon={Compass} judul="Izinkan sensor gerak" aksi={<Btn jenis="utama" onClick={async () => setIzin(await izinGerak())}>Izinkan</Btn>}>HP ini meminta izin sekali sebelum kompasnya bisa dibaca.</Kosong>
  if (k === false) return <Catatan awas>HP atau browser ini tidak memberi data kompas. Di aplikasi Android, HP-nya harus punya sensor magnet.</Catatan>
  return <><div className="kotak" style={{ paddingTop: 30, justifyItems: 'center' }}><div className="jarum"><i className="panah" /><div style={{ transform: `rotate(${-(k ? k.arah : 0)}deg)` }}>{Array.from({ length: 72 }, (_, i) => <i key={i} style={{ position: 'absolute', left: '50%', top: 0, height: '50%', width: 2, marginLeft: -1, transformOrigin: 'bottom', transform: `rotate(${i * 5}deg)`, background: `linear-gradient(var(--tinta) ${i % 6 ? 5 : 10}%, transparent 0)`, opacity: i % 6 ? .35 : 1 }} />)}{(['U', 'T', 'S', 'B'] as const).map((n, i) => <span key={n} style={{ transform: `rotate(${i * 90}deg) translateY(calc(max(-95px, -25vw))) rotate(${-i * 90 + (k ? k.arah : 0)}deg)`, color: i ? undefined : 'var(--bahaya)' }}>{n}</span>)}</div></div><div className="jawab"><b data-testid="arah-kompas">{a}°</b><span style={{ fontSize: 20, fontWeight: 700, color: 'var(--tinta)' }}>{mataAngin(a)}</span></div></div>
    <p className="redup">Jauhkan dari besi, magnet, dan casing bermagnet. Kalau arahnya melantur, gerakkan HP membentuk angka 8. Yang ditunjuk utara magnet, bedanya di Indonesia paling banyak sekitar 5°.</p></>
}
