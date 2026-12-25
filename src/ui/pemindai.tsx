import { useEffect, useRef, useState } from 'react'
import { Btn, Catatan } from './kit'
import { bacaKode } from '../lib/qr'

/** Kamera yang membaca kode. Biasanya berhenti setelah satu kode; dengan `terus`, kamera tetap menyala dan kode yang sama baru dibaca lagi setelah 1,8 detik. */
export function Pemindai({ on, terus, pendek }: { on: (teks: string, format: string) => void; terus?: boolean; pendek?: boolean }) {
  const vid = useRef<HTMLVideoElement>(null), [gagal, setGagal] = useState(''), [obor, setObor] = useState<boolean | null>(null), [kena, setKena] = useState(0), tr = useRef<MediaStreamTrack | null>(null), cb = useRef(on); cb.current = on
  useEffect(() => {
    let hidup = true, s: MediaStream | null = null, id = 0, n = 0, lalu = '', kapan = 0; const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!
    const baca = async () => {
      const v = vid.current; if (!v || v.readyState < 2 || !v.videoWidth) return null
      // Tiap bingkai kelima diperiksa penuh dan teliti; sisanya hanya bagian tengah, supaya terbaca seketika.
      const teliti = ++n % 5 === 0, W = v.videoWidth, H = v.videoHeight, sw = teliti ? W : Math.min(W, H) * .86, sh = teliti ? H : sw, q = Math.min(1, (teliti ? 1280 : 800) / Math.max(sw, sh)); c.width = sw * q; c.height = sh * q
      x.drawImage(v, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, c.width, c.height); return bacaKode(x.getImageData(0, 0, c.width, c.height), teliti)
    }
    const loop = async () => {
      if (!hidup) return
      try {
        const r = await baca(); if (!hidup) return
        if (r) { if (!terus) { hidup = false; s?.getTracks().forEach(t => t.stop()); cb.current(r.text, r.format); return } if (r.text !== lalu || Date.now() - kapan > 1800) { cb.current(r.text, r.format); setKena(k => k + 1) } lalu = r.text; kapan = Date.now() }
      } catch { setGagal('Mesin pemindai belum terunduh. Sambungkan internet sekali.'); return }
      id = window.setTimeout(loop, 40)
    }
    if (!navigator.mediaDevices) { setGagal('Kamera tidak tersedia di sini. Pakai foto saja.'); return }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } }).then(m => { if (!hidup) return m.getTracks().forEach(t => t.stop()); s = m; tr.current = m.getVideoTracks()[0]; if ((tr.current.getCapabilities?.() as { torch?: boolean })?.torch) setObor(false); if (vid.current) vid.current.srcObject = m; loop() }, () => setGagal('Kamera tidak diizinkan. Buka izin kamera, atau pilih foto kode dari galeri.'))
    return () => { hidup = false; clearTimeout(id); s?.getTracks().forEach(t => t.stop()) }
  }, []) // eslint-disable-line
  if (gagal) return <Catatan awas>{gagal}</Catatan>
  return <div className="panggung" style={{ background: '#000', aspectRatio: pendek ? '16 / 9' : '1' }}><video ref={vid} autoPlay muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /><div aria-hidden key={kena} className={kena ? 'bidik kena' : 'bidik'} style={{ inset: pendek ? '18% 14%' : '16%' }} />{obor !== null && <Btn kecil style={{ position: 'absolute', bottom: 12, background: '#fff', color: '#000' }} onClick={() => { tr.current?.applyConstraints({ advanced: [{ torch: !obor } as MediaTrackConstraintSet] }); setObor(!obor) }}>{obor ? 'Matikan senter' : 'Senter'}</Btn>}</div>
}
