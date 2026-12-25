import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { ArrowsClockwise, Flashlight } from '@phosphor-icons/react'
import { Btn, Catatan, IkonBtn } from './kit'
import { ctx2d, kanvas } from '../lib/image'

export interface KameraRef { ambil: () => HTMLCanvasElement | null; video: () => HTMLVideoElement | null; trek: () => MediaStreamTrack | null; senter: (on: boolean) => Promise<boolean> }
type Mampu = MediaTrackCapabilities & { torch?: boolean; zoom?: { min: number; max: number; step: number } }
/** Pratinjau kamera langsung. Foto diambil dari bingkai video, jadi tanpa jeda dan tidak lewat galeri. */
export function Kamera({ ref, children, depan: awal = false, rasio = '3 / 4', gaya, zoom, kendali = true, siap, ukuran = 1920 }: { ref?: Ref<KameraRef>; children?: ReactNode; depan?: boolean; rasio?: string; gaya?: React.CSSProperties; zoom?: number; kendali?: boolean; siap?: (m: Mampu) => void; ukuran?: number }) {
  const vid = useRef<HTMLVideoElement>(null), tr = useRef<MediaStreamTrack | null>(null), [gagal, setGagal] = useState(''), [depan, setDepan] = useState(awal), [obor, setObor] = useState<boolean | null>(null), [ulang, setUlang] = useState(0)
  const senter = async (on: boolean) => { try { await tr.current?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }); setObor(on); return !!(tr.current?.getCapabilities?.() as Mampu)?.torch } catch { return false } }
  useImperativeHandle(ref, () => ({ video: () => vid.current, trek: () => tr.current, senter, ambil: () => { const v = vid.current; if (!v?.videoWidth) return null; const c = kanvas(v.videoWidth, v.videoHeight), x = ctx2d(c); if (depan) { x.translate(c.width, 0); x.scale(-1, 1) } x.drawImage(v, 0, 0); return c } }))
  useEffect(() => {
    let hidup = true, s: MediaStream | null = null; setGagal(''); setObor(null)
    if (!navigator.mediaDevices) { setGagal('Kamera tidak tersedia di sini.'); return }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: depan ? 'user' : 'environment', width: { ideal: ukuran }, height: { ideal: Math.round(ukuran * .75) } } }).then(m => {
      if (!hidup) return m.getTracks().forEach(t => t.stop())
      s = m; tr.current = m.getVideoTracks()[0]; const c = (tr.current.getCapabilities?.() ?? {}) as Mampu; if (c.torch) setObor(false); siap?.(c); if (vid.current) vid.current.srcObject = m
      tr.current.onended = () => hidup && setGagal('Kamera dipakai aplikasi lain.')
    }, e => hidup && setGagal(e?.name === 'NotAllowedError' ? 'Kamera belum diizinkan. Buka izin aplikasi ini di pengaturan HP, lalu izinkan Kamera.' : 'Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakainya.'))
    return () => { hidup = false; tr.current = null; s?.getTracks().forEach(t => t.stop()) }
  }, [depan, ulang]) // eslint-disable-line
  useEffect(() => { if (zoom) tr.current?.applyConstraints({ advanced: [{ zoom } as MediaTrackConstraintSet] }).catch(() => {}) }, [zoom])
  if (gagal) return <div className="kotak"><Catatan awas>{gagal}</Catatan><Btn onClick={() => setUlang(x => x + 1)}>Coba lagi</Btn></div>
  return <div className="panggung" style={{ background: '#000', aspectRatio: rasio, touchAction: 'pan-y', ...gaya }}><video ref={vid} autoPlay muted playsInline data-testid="kamera" style={{ width: '100%', height: '100%', objectFit: 'cover', transform: depan ? 'scaleX(-1)' : undefined }} />{children}
    {kendali && <div className="kendali-kamera"><IkonBtn ikon={ArrowsClockwise} label="Ganti kamera" onClick={() => setDepan(d => !d)} />{obor !== null && <IkonBtn ikon={Flashlight} label={obor ? 'Matikan senter' : 'Nyalakan senter'} aria-pressed={obor} onClick={() => senter(!obor)} />}</div>}</div>
}
