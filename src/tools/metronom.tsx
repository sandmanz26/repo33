import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from '@phosphor-icons/react'
import { Btn, Geser, IkonBtn, Pilih } from '../ui/kit'
import { Minus, Plus } from '@phosphor-icons/react'
import { useStored } from '../lib/store'
import { audioCtx, bip } from '../lib/audio'
import { layarMenyala } from '../lib/notif'

const ISTILAH: [number, string][] = [[60, 'Largo'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [168, 'Allegro'], [200, 'Presto'], [999, 'Prestissimo']]
export const tempoDariKetukan = (t: number[]) => { const d = t.slice(1).map((x, i) => x - t[i]); return d.length ? Math.round(60000 / (d.reduce((a, b) => a + b, 0) / d.length)) : 0 }
export default function Metronom() {
  const [a, setA] = useStored('metronom', { bpm: 100, birama: 4, bagi: 1 }), [on, setOn] = useState(false), [ke, setKe] = useState(-1), ket = useRef<number[]>([]), ref = useRef(a); ref.current = a; const bpm = (v: number) => setA(o => ({ ...o, bpm: Math.min(280, Math.max(30, Math.round(v))) }))
  // Ketukan dijadwalkan di jam audio 120 ms ke depan, bukan memakai setInterval yang bisa meleset.
  useEffect(() => { if (!on) return; const c = audioCtx(); let n = 0, t = c.currentTime + .08; const antre: { t: number; k: number }[] = []; layarMenyala(true)
    const id = setInterval(() => { while (t < c.currentTime + .12) { const { bpm, birama, bagi } = ref.current, k = Math.floor(n / bagi) % birama, inti = n % bagi === 0; bip(inti ? (k === 0 ? 1500 : 1000) : 700, .04, inti ? .6 : .22, t); if (inti) antre.push({ t, k }); t += 60 / bpm / bagi; n++ } while (antre.length && antre[0].t <= c.currentTime) setKe(antre.shift()!.k) }, 25)
    return () => { clearInterval(id); setKe(-1); layarMenyala(false) } }, [on])
  const tap = () => { const n = performance.now(), l = ket.current; if (l.length && n - l.at(-1)! > 2200) l.length = 0; l.push(n); if (l.length > 6) l.shift(); const v = tempoDariKetukan(l); if (v) bpm(v) }
  return <><div className="kotak"><div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }} aria-hidden>{Array.from({ length: a.birama }, (_, i) => <i key={i} style={{ width: 28, height: 28, borderRadius: 14, background: ke === i ? 'var(--c)' : 'var(--garis)', transform: ke === i ? 'scale(1.2)' : undefined }} />)}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><IkonBtn ikon={Minus} label="Lebih pelan" onClick={() => bpm(a.bpm - 1)} /><div style={{ textAlign: 'center', minWidth: 170 }}><div style={{ fontSize: 86, fontWeight: 800, lineHeight: 1, letterSpacing: '-.05em', fontVariantNumeric: 'tabular-nums' }} data-testid="bpm">{a.bpm}</div><span className="redup">{ISTILAH.find(x => a.bpm < x[0])![1]}</span></div><IkonBtn ikon={Plus} label="Lebih cepat" onClick={() => bpm(a.bpm + 1)} /></div>
      <Geser label="Tempo" value={a.bpm} on={bpm} min={30} max={280} tampil={`${a.bpm} BPM`} /><div className="aksi"><Btn jenis="utama" ikon={on ? Pause : Play} onClick={() => { audioCtx(); setOn(!on) }}>{on ? 'Berhenti' : 'Mulai'}</Btn><Btn onPointerDown={tap} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') tap() }}>Ketuk tempo</Btn></div></div>
    <div className="kotak"><h2>Birama</h2><Pilih berjudul label="Birama" value={a.birama} on={birama => setA({ ...a, birama })} opsi={[[2, '2/4'], [3, '3/4'], [4, '4/4'], [5, '5/4'], [6, '6/8'], [7, '7/8']]} /><h2>Pecahan ketukan</h2><Pilih berjudul label="Pecahan" value={a.bagi} on={bagi => setA({ ...a, bagi })} opsi={[[1, 'Tidak'], [2, 'Dua'], [3, 'Tiga'], [4, 'Empat']]} /></div></>
}
