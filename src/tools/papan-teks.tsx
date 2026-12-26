import { useEffect, useState } from 'react'
import { X } from '@phosphor-icons/react'
import { Area, Btn, Geser, IkonBtn, Kolom, Pilih, Saklar } from '../ui/kit'
import { useStored } from '../lib/store'
import { kecerahan } from '../lib/hp'
import { layarMenyala } from '../lib/notif'

const WARNA = { putih: ['#000', '#fff', 'Putih'], kuning: ['#000', '#ffd426', 'Kuning'], merah: ['#c4122e', '#fff', 'Merah'], hijau: ['#000', '#39ff6a', 'Hijau'], terang: ['#fff', '#000', 'Hitam'] } as const
export default function PapanTeks() {
  const [o, setO] = useStored('papan-teks', { t: '', w: 'kuning' as keyof typeof WARNA, jalan: true, laju: 5, kedip: false }), [on, setOn] = useState(false), t = o.t.trim(), [bg, fg] = WARNA[o.w]
  useEffect(() => { if (!on) return; layarMenyala(true, 'papan'); kecerahan(1); return () => { layarMenyala(false, 'papan'); kecerahan(-1) } }, [on])
  // Tulisan diam sebesar mungkin yang masih muat; tulisan berjalan selalu setinggi layar.
  const kata = Math.max(...t.split(/\s+/).map(x => x.length), 1), uk = o.jalan ? '62dvw' : `min(${150 / kata}dvh, ${Math.sqrt(9000 / Math.max(1, t.length))}dvw)`
  return <><div className="kotak"><Kolom label="Tulisan"><Area rows={2} value={o.t} on={v => setO({ ...o, t: v.replace(/\n/g, ' ') })} placeholder="JEMPUT PAK HADI" maxLength={160} /></Kolom><div style={{ background: bg, color: fg, borderRadius: 10, padding: '18px 14px', fontWeight: 850, fontSize: 30, textAlign: 'center', overflowWrap: 'anywhere', lineHeight: 1.1 }}>{t || 'Tulisanmu'}</div><Btn jenis="utama" disabled={!t} onClick={() => setOn(true)}>Tampilkan sepenuh layar</Btn></div>
    <div className="kotak"><Pilih label="Warna" value={o.w} on={w => setO({ ...o, w })} opsi={(Object.keys(WARNA) as (keyof typeof WARNA)[]).map(k => [k, WARNA[k][2]] as const)} /><Pilih label="Gerak" value={o.jalan ? 1 : 0} on={v => setO({ ...o, jalan: !!v })} opsi={[[1, 'Berjalan'], [0, 'Diam']]} />{o.jalan && <Geser label="Kecepatan" value={o.laju} on={laju => setO({ ...o, laju })} min={1} max={10} />}<Saklar label="Berkedip" value={o.kedip} on={kedip => setO({ ...o, kedip })} /></div>
    {on && <div className="layar-penuh" style={{ background: bg, color: fg }} data-testid="papan" onClick={() => setOn(false)}><IkonBtn className="tutup" ikon={X} label="Tutup papan" onClick={() => setOn(false)} /><div className={'lari-teks' + (o.jalan ? '' : ' diam') + (o.kedip ? ' kedip' : '')} style={{ fontSize: uk, '--lama': `${Math.max(2, (t.length + 6) * (1.15 - o.laju / 10))}s` } as React.CSSProperties}><span>{t}</span></div></div>}</>
}
