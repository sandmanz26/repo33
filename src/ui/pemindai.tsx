import { useEffect, useRef, useState } from 'react'
import { Btn, Catatan } from './kit'
import { bacaKode } from '../lib/qr'

/** Kamera yang terus membaca sampai menemukan satu kode. */
export function Pemindai({ on }: { on: (teks: string, format: string) => void }) {
  const vid = useRef<HTMLVideoElement>(null), [gagal, setGagal] = useState(''), [obor, setObor] = useState<boolean | null>(null), tr = useRef<MediaStreamTrack | null>(null), cb = useRef(on); cb.current = on
  useEffect(() => {
    let hidup = true, s: MediaStream | null = null, id = 0; const c = document.createElement('canvas')
    const loop = async () => { const v = vid.current; if (!hidup) return; if (v && v.readyState >= 2 && v.videoWidth) { const q = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * q; c.height = v.videoHeight * q; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(v, 0, 0, c.width, c.height); try { const r = await bacaKode(x.getImageData(0, 0, c.width, c.height)); if (r && hidup) { hidup = false; s?.getTracks().forEach(t => t.stop()); cb.current(r.text, r.format); return } } catch { setGagal('Mesin pemindai belum terunduh. Sambungkan internet sekali.'); return } } id = window.setTimeout(loop, 140) }
    if (!navigator.mediaDevices) { setGagal('Kamera tidak tersedia di sini. Pakai foto saja.'); return }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } }).then(m => { if (!hidup) return m.getTracks().forEach(t => t.stop()); s = m; tr.current = m.getVideoTracks()[0]; if ((tr.current.getCapabilities?.() as { torch?: boolean })?.torch) setObor(false); vid.current!.srcObject = m; loop() }, () => setGagal('Kamera tidak diizinkan. Buka izin kamera, atau pilih foto QR dari galeri.'))
    return () => { hidup = false; clearTimeout(id); s?.getTracks().forEach(t => t.stop()) }
  }, [])
  if (gagal) return <Catatan awas>{gagal}</Catatan>
  return <div className="panggung" style={{ background: '#000', aspectRatio: '1' }}><video ref={vid} autoPlay muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /><div aria-hidden style={{ position: 'absolute', inset: '16%', border: '3px solid #fff', borderRadius: 18, boxShadow: '0 0 0 400px rgb(0 0 0 / .4)' }} />{obor !== null && <Btn kecil style={{ position: 'absolute', bottom: 12, background: '#fff', color: '#000' }} onClick={() => { tr.current?.applyConstraints({ advanced: [{ torch: !obor } as MediaTrackConstraintSet] }); setObor(!obor) }}>{obor ? 'Matikan senter' : 'Senter'}</Btn>}</div>
}
