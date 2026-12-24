import { useEffect, useRef, useState } from 'react'
import { Guitar, Microphone } from '@phosphor-icons/react'
import { Btn, Kolom, Langkah, Pilih } from '../ui/kit'
import { useStored } from '../lib/store'
import { audioCtx, hzMidi, midiHz, nada, NAMA_NADA } from '../lib/audio'
import { kabar } from '../ui/dialog'
import { layarMenyala } from '../lib/notif'

const SENAR: Record<string, number[]> = { Gitar: [40, 45, 50, 55, 59, 64], 'Drop D': [38, 45, 50, 55, 59, 64], Ukulele: [67, 60, 64, 69], Bass: [28, 33, 38, 43], Biola: [55, 62, 69, 76], Bebas: [] }
const nama = (m: number) => NAMA_NADA[((m % 12) + 12) % 12], okt = (m: number) => Math.floor(m / 12) - 1
export default function Tuner() {
  const [alat, setAlat] = useStored('tuner', 'Gitar'), [a4, setA4] = useStored('tuner-a4', 440), [on, setOn] = useState(false), [h, setH] = useState<{ m: number; c: number; hz: number } | null>(null), st = useRef<{ s: MediaStream; stop: () => void } | null>(null)
  const mati = () => { st.current?.stop(); st.current = null; setOn(false); setH(null); layarMenyala(false) }
  const hidup = useRef(true); useEffect(() => { hidup.current = true; return () => { hidup.current = false; st.current?.stop(); layarMenyala(false) } }, []); const atur = useRef({ alat, a4 }); atur.current = { alat, a4 }
  const nyala = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (!hidup.current) return s.getTracks().forEach(t => t.stop()); const c = audioCtx(), src = c.createMediaStreamSource(s), an = c.createAnalyser(); an.fftSize = 4096; src.connect(an); const b = new Float32Array(4096), hal: number[] = []; let diam = 0
      const id = setInterval(() => { an.getFloatTimeDomainData(b); const r = nada(b, c.sampleRate, atur.current.alat === 'Bass' ? 28 : 60); if (!r) { if (++diam > 12) { hal.length = 0; setH(null) } return } diam = 0; const m = hzMidi(r.hz, atur.current.a4); if (hal.length && Math.abs(hal.at(-1)! - m) > .8) hal.length = 0; hal.push(m); if (hal.length > 5) hal.shift(); const md = [...hal].sort((x, y) => x - y)[hal.length >> 1], S = SENAR[atur.current.alat], t = S.length ? S.reduce((p, q) => (Math.abs(q - md) < Math.abs(p - md) ? q : p)) : Math.round(md); setH({ m: t, c: (md - t) * 100, hz: r.hz }) }, 70)
      st.current = { s, stop: () => { clearInterval(id); src.disconnect(); s.getTracks().forEach(t => t.stop()) } }; setOn(true); layarMenyala(true)
    } catch { kabar('Mikrofon tidak diizinkan. Buka izin mikrofon untuk aplikasi ini.', true) }
  }
  const bunyi = (m: number) => { const c = audioCtx(), t = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + 2.4); g.connect(c.destination);[1, 2, 3, 4].forEach(k => { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = midiHz(m, a4) * k; q.gain.value = 1 / k ** 1.4; o.connect(q).connect(g); o.start(t); o.stop(t + 2.5) }) }
  const pas = h && Math.abs(h.c) < 5, x = h ? Math.max(-50, Math.min(50, h.c)) : 0
  return <><div className="kotak" data-testid="tuner" data-nada={h ? nama(h.m) + okt(h.m) : ''} data-sen={h ? Math.round(h.c) : ''}><div style={{ textAlign: 'center' }}><div style={{ fontSize: 110, fontWeight: 800, lineHeight: 1, letterSpacing: '-.05em', color: pas ? 'var(--baik)' : undefined, minHeight: 110 }}>{h ? <>{nama(h.m)}<small style={{ fontSize: 34, letterSpacing: 0 }}>{okt(h.m)}</small></> : <Guitar size={92} weight="duotone" style={{ display: 'block', margin: '0 auto' }} />}</div><p style={{ fontWeight: 650, fontSize: 18 }}>{!on ? 'Nyalakan mikrofon, lalu petik satu senar' : !h ? 'Petik satu senar' : pas ? 'Pas' : h.c < 0 ? 'Terlalu rendah, kencangkan' : 'Terlalu tinggi, kendurkan'}</p></div>
      <div style={{ position: 'relative', height: 64 }} aria-hidden>{Array.from({ length: 21 }, (_, i) => <i key={i} style={{ position: 'absolute', left: `${i * 5}%`, bottom: 0, width: 2, marginLeft: -1, height: i === 10 ? 44 : i % 5 ? 16 : 28, background: i === 10 ? 'var(--baik)' : 'var(--garis)' }} />)}<i style={{ position: 'absolute', left: `${50 + x}%`, top: 0, bottom: 0, width: 6, marginLeft: -3, borderRadius: 3, background: pas ? 'var(--baik)' : 'var(--c)', opacity: h ? 1 : .2, transition: 'left .1s' }} /></div>{h && <p className="redup" style={{ textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>{h.hz.toFixed(1).replace('.', ',')} Hz, {h.c > 0 ? '+' : ''}{Math.round(h.c)} sen</p>}
      <Btn jenis={on ? '' : 'utama'} ikon={Microphone} onClick={on ? mati : nyala}>{on ? 'Matikan mikrofon' : 'Nyalakan mikrofon'}</Btn></div>
    <Pilih label="Alat musik" value={alat} on={setAlat} opsi={Object.keys(SENAR).map(k => [k, k] as const)} />
    {SENAR[alat]?.length > 0 && <div className="kotak"><h2>Dengarkan nada acuan</h2><div style={{ display: 'grid', gridTemplateColumns: `repeat(${SENAR[alat].length}, 1fr)`, gap: 6 }}>{SENAR[alat].map((m, i) => <Btn key={i} onClick={() => bunyi(m)} aria-label={`Bunyikan ${nama(m)}${okt(m)}`} style={{ padding: 0, height: 56, fontSize: 18, background: h?.m === m ? 'var(--c)' : undefined, color: h?.m === m ? 'var(--dc)' : undefined }}>{nama(m)}</Btn>)}</div></div>}
    <div className="kotak"><Kolom baris label="Nada acuan A4"><Langkah label="A4" value={a4} on={setA4} min={415} max={466} akhiran=" Hz" /></Kolom></div></>
}
