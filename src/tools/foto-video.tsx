import { useEffect, useRef, useState } from 'react'
import { Camera, CaretLeft, CaretRight } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, Geser, Hasil } from '../ui/kit'
import { ctx2d, jadiBerkas, kanvas } from '../lib/image'
import { getar } from '../lib/notif'
import { durasi, num } from '../lib/format'
import type { Berkas } from '../lib/files'

export default function FotoVideo() {
  const [f, setF] = useState<File | null>(null), [url, setUrl] = useState(''), [d, setD] = useState(0), [t, setT] = useState(0), [jadi, setJadi] = useState<Berkas[]>([]), [salah, setSalah] = useState(''), v = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (!f) return; const u = URL.createObjectURL(f); setUrl(u); setSalah(''); setD(0); setT(0); return () => URL.revokeObjectURL(u) }, [f])
  if (!f) return <AmbilBerkas terima={['video']} on={([x]) => { setJadi([]); setF(x) }} label="Pilih video" />
  const ke = (x: number) => { const e = v.current; if (!e) return; e.pause(); const n = Math.max(0, Math.min(d, x)); setT(n); e.currentTime = n }
  const ambil = async () => { const e = v.current!; if (e.seeking) await new Promise(r => e.addEventListener('seeked', r, { once: true })); const c = kanvas(e.videoWidth, e.videoHeight); ctx2d(c).drawImage(e, 0, 0); getar(); const b = await jadiBerkas(c, f.name, `-${num(e.currentTime, 2).replace(/[.,]/g, '_')}dtk`, 'image/jpeg', .95); setJadi(o => [...o.filter(x => x.name !== b.name), b]) }
  return <>{salah ? <Catatan awas>{salah}</Catatan> : <div className="panggung" style={{ background: '#000', touchAction: 'auto' }}><video ref={v} src={url || undefined} playsInline muted preload="auto" style={{ maxHeight: '50vh', width: '100%' }} onLoadedMetadata={e => { setD(e.currentTarget.duration); e.currentTarget.currentTime = .001 }} onTimeUpdate={e => setT(e.currentTarget.currentTime)} onError={() => setSalah('Format video ini belum bisa dibuka di HP ini.')} onClick={e => (e.currentTarget.paused ? e.currentTarget.play() : e.currentTarget.pause())} /></div>}
    {d > 0 && <div className="kotak"><Geser label="Posisi" value={t} on={ke} min={0} max={d} step={.01} tampil={`${durasi(t)} / ${durasi(d)}`} /><div className="aksi"><Btn ikon={CaretLeft} onClick={() => ke(t - 1 / 30)}>Mundur</Btn><Btn ikon={CaretRight} onClick={() => ke(t + 1 / 30)}>Maju</Btn></div><Btn jenis="utama" ikon={Camera} onClick={ambil}>Ambil foto ini</Btn></div>}
    <Hasil files={jadi} dari="foto-video" /><Btn onClick={() => setF(null)}>Video lain</Btn></>
}
