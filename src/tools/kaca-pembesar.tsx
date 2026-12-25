import { useRef, useState } from 'react'
import { DownloadSimple, Snowflake, Sun } from '@phosphor-icons/react'
import { Btn, Geser, Hasil, Pilih } from '../ui/kit'
import { Kamera, type KameraRef } from '../ui/kamera'
import { FotoTitik } from '../ui/foto-titik'
import { useStored } from '../lib/store'
import { ctx2d, kanvas, keBlob } from '../lib/image'
import { getar } from '../lib/notif'
import { stamp, num } from '../lib/format'
import type { Berkas } from '../lib/files'

const SARING = { asli: ['Asli', 'none'], tajam: ['Kontras', 'grayscale(1) contrast(1.9) brightness(1.1)'], balik: ['Putih di hitam', 'grayscale(1) contrast(1.9) invert(1)'], kuning: ['Kuning di hitam', 'grayscale(1) contrast(1.9) invert(1) sepia(1) saturate(9) hue-rotate(3deg)'] } as const
export default function KacaPembesar() {
  const cam = useRef<KameraRef>(null), [z, setZ] = useState(2), [batas, setBatas] = useState<{ min: number; max: number } | null>(null), [s, setS] = useStored<keyof typeof SARING>('kaca-saring', 'asli'), [beku, setBeku] = useState<HTMLCanvasElement | null>(null), [obor, setObor] = useState<boolean | null>(null), [jadi, setJadi] = useState<Berkas[]>([])
  // Zoom kamera dipakai sampai batasnya; sisanya diperbesar di layar.
  const optik = batas ? Math.min(z * batas.min, batas.max) : 1, layar = batas ? z / (optik / batas.min) : z
  const bekukan = () => { getar(); setJadi([]); if (beku) return setBeku(null); const c = cam.current?.ambil(); if (!c) return; const w = c.width / layar, h = c.height / layar, k = kanvas(w, h); ctx2d(k).drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, w, h); setBeku(k) }
  const simpan = async () => { if (!beku) return; const k = kanvas(beku.width, beku.height), x = ctx2d(k); x.filter = SARING[s][1]; x.drawImage(beku, 0, 0); setJadi([{ name: `perbesar-${stamp()}.jpg`, blob: await keBlob(k, 'image/jpeg', .9) }]) }
  return <><div style={{ filter: SARING[s][1], borderRadius: 10, overflow: 'hidden' }}>{beku ? <FotoTitik c={beku} titik={[]} tinggi="66dvh" /> : <div className="kaca" style={{ '--z': layar } as React.CSSProperties}><Kamera ref={cam} zoom={batas ? optik : undefined} kendali={false} rasio="3 / 4" siap={m => { if (m.zoom) setBatas({ min: m.zoom.min || 1, max: m.zoom.max }); setObor(m.torch ? false : null) }} /></div>}</div>
    <div className="kotak">{!beku && <Geser label="Perbesar" value={z} on={setZ} min={1} max={12} step={.1} tampil={`${num(z, 1)}×`} />}{beku && <p className="redup">Dibekukan. Cubit untuk memperbesar lagi.</p>}<div className="aksi"><Btn jenis="utama" ikon={Snowflake} aria-pressed={!!beku} onClick={bekukan}>{beku ? 'Lanjutkan kamera' : 'Bekukan'}</Btn>{obor !== null && !beku && <Btn ikon={Sun} aria-pressed={obor} onClick={async () => { await cam.current?.senter(!obor); setObor(!obor) }}>{obor ? 'Matikan senter' : 'Senter'}</Btn>}{beku && <Btn ikon={DownloadSimple} onClick={simpan}>Simpan</Btn>}</div><Pilih label="Warna" value={s} on={setS} opsi={(Object.keys(SARING) as (keyof typeof SARING)[]).map(k => [k, SARING[k][0]] as const)} /></div><Hasil files={jadi} dari="kaca-pembesar" /></>
}
