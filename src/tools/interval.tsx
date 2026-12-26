import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Stop } from '@phosphor-icons/react'
import { Btn, Jam, Kolom, Langkah, Lipat, Pilih, Saklar } from '../ui/kit'
import { useStored } from '../lib/store'
import { durasi } from '../lib/format'
import { audioCtx, bip, lonceng } from '../lib/audio'
import { getar, layarMenyala } from '../lib/notif'
import { Lingkar } from './fokus'

interface Set_ { siap: number; kerja: number; rehat: number; ronde: number; set: number; antar: number }
const PRESET: Record<string, Set_> = { Tabata: { siap: 10, kerja: 20, rehat: 10, ronde: 8, set: 1, antar: 60 }, 'HIIT 40/20': { siap: 10, kerja: 40, rehat: 20, ronde: 6, set: 2, antar: 60 }, EMOM: { siap: 10, kerja: 60, rehat: 0, ronde: 10, set: 1, antar: 0 }, 'Tinju': { siap: 10, kerja: 180, rehat: 60, ronde: 6, set: 1, antar: 0 } }
export function rencana(s: Set_) { const o: { j: 'siap' | 'kerja' | 'rehat' | 'antar'; d: number; r: number; s: number }[] = []; if (s.siap) o.push({ j: 'siap', d: s.siap, r: 1, s: 1 }); for (let i = 1; i <= s.set; i++) { for (let r = 1; r <= s.ronde; r++) { o.push({ j: 'kerja', d: s.kerja, r, s: i }); if (s.rehat && r < s.ronde) o.push({ j: 'rehat', d: s.rehat, r, s: i }) } if (s.antar && i < s.set) o.push({ j: 'antar', d: s.antar, r: s.ronde, s: i }) } return o }
const NAMA = { siap: 'Siap-siap', kerja: 'Gerak', rehat: 'Istirahat', antar: 'Istirahat antar set' }

export default function Interval() {
  const [s, setS] = useStored<Set_>('interval', PRESET.Tabata), [suara, setSuara] = useStored('interval-suara', true), [j, setJ] = useState<{ mulai: number; jeda: number | null } | null>(null), [, tik] = useState(0), dulu = useRef({ i: -1, d: -1 }), r = rencana(s), tot = r.reduce((a, x) => a + x.d, 0)
  const t = j ? ((j.jeda ?? Date.now()) - j.mulai) / 1000 : 0; let i = 0, ac = 0; while (i < r.length && ac + r[i].d <= t) ac += r[i++].d; const kini = r[i], sisa = kini ? ac + kini.d - t : 0
  useEffect(() => { if (!j || j.jeda) return; const id = setInterval(() => tik(x => x + 1), 100); return () => clearInterval(id) }, [j])
  useEffect(() => () => { layarMenyala(false) }, [])
  useEffect(() => {
    if (!j || j.jeda) return
    if (!kini) { lonceng(); getar(true); layarMenyala(false); setJ(null); dulu.current = { i: -1, d: -1 }; if (suara) ucap('Selesai. Kerja bagus.'); return }
    const d = Math.ceil(sisa); if (i !== dulu.current.i) { if (dulu.current.i >= 0 || kini.j === 'siap') bip(kini.j === 'kerja' ? 1200 : 600, .45, .5); getar(true); if (suara) ucap(NAMA[kini.j]) } else if (d !== dulu.current.d && d <= 3 && d > 0) bip(880, .1, .4); dulu.current = { i, d }
  })
  const ucap = (x: string) => { try { const u = new SpeechSynthesisUtterance(x); u.lang = 'id-ID'; speechSynthesis.cancel(); speechSynthesis.speak(u) } catch { /* tak ada suara */ } }, u = (p: Partial<Set_>) => setS(o => ({ ...o, ...p }))
  const baris = ([k, l, a, b, c, d]: readonly [keyof typeof s, string, number, number, number, string]) => <Kolom baris key={k} label={l}><Langkah label={l} value={s[k]} on={v => u({ [k]: v })} min={a} max={b} step={c} akhiran={d} /></Kolom>
  if (j && kini) return <><div className={'kotak ' + (kini.j === 'kerja' ? 'merah' : 'hijau')} style={{ background: kini.j === 'siap' ? 'var(--muka)' : 'var(--c)', color: kini.j === 'siap' ? 'inherit' : 'var(--dc)' }}><div style={{ textAlign: 'center' }}><h2 style={{ fontSize: 30 }}>{NAMA[kini.j]}</h2><div style={{ fontSize: 120, fontWeight: 800, lineHeight: 1.1, letterSpacing: '-.05em', fontVariantNumeric: 'tabular-nums' }}>{Math.ceil(sisa)}</div><b style={{ fontSize: 20 }}>Ronde {kini.r} dari {s.ronde}{s.set > 1 && `, set ${kini.s} dari ${s.set}`}</b><p>{r[i + 1] ? `Berikutnya: ${NAMA[r[i + 1].j].toLowerCase()} ${r[i + 1].d} detik` : 'Ini yang terakhir'}</p></div></div>
    <div className="kerja"><span>Sisa total<b>{durasi(tot - t)}</b></span><i style={{ '--p': `${(t / tot) * 100}%` } as React.CSSProperties} /></div>
    <div className="aksi"><Btn jenis="utama" ikon={j.jeda ? Play : Pause} onClick={() => setJ(j.jeda ? { mulai: j.mulai + Date.now() - j.jeda, jeda: null } : { ...j, jeda: Date.now() })}>{j.jeda ? 'Lanjut' : 'Jeda'}</Btn><Btn ikon={Stop} onClick={() => { setJ(null); layarMenyala(false); dulu.current = { i: -1, d: -1 } }}>Berhenti</Btn></div></>
  return <><div className="kotak"><Lingkar p={1}><div className="waktu"><Jam t={durasi(tot)} /></div><b>{s.ronde * s.set} ronde</b></Lingkar><Btn jenis="utama" ikon={Play} onClick={() => { audioCtx(); layarMenyala(true); setJ({ mulai: Date.now(), jeda: null }) }}>Mulai</Btn></div>
    <Pilih label="Pola siap pakai" value={Object.keys(PRESET).find(k => JSON.stringify(PRESET[k]) === JSON.stringify(s)) ?? ''} on={k => setS(PRESET[k])} opsi={Object.keys(PRESET).map(k => [k, k] as const)} />
    <div className="kotak">{([['kerja', 'Gerak', 5, 600, 5, ' dtk'], ['rehat', 'Istirahat', 0, 300, 5, ' dtk'], ['ronde', 'Ronde', 1, 50, 1, '']] as const).map(baris)}</div>
    <Lipat judul="Set, persiapan, dan suara">{([['set', 'Set', 1, 10, 1, ''], ['antar', 'Jeda antar set', 0, 300, 10, ' dtk'], ['siap', 'Persiapan', 0, 60, 5, ' dtk']] as const).map(baris)}<Saklar label="Aba-aba suara" value={suara} on={setSuara} /></Lipat></>
}
