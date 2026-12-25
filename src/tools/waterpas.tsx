import { useEffect, useRef, useState } from 'react'
import { ArrowsClockwise, Crosshair, Lock, LockOpen } from '@phosphor-icons/react'
import { Btn, Catatan, Desimal, Kolom, Lembar, Pilih } from '../ui/kit'
import { Kamera } from '../ui/kamera'
import { useGravitasi } from '../lib/pakai-gerak'
import { useStored } from '../lib/store'
import { persen, sudut, taraBalik, tinggiBenda } from '../lib/sinyal'
import { getar, layarMenyala } from '../lib/notif'
import { num, numT } from '../lib/format'

interface Tara { x: number; y: number; tepi: number }
const NOL: Tara = { x: 0, y: 0, tepi: 0 }, dj = (d: number, n = 1) => `${numT(Math.abs(d) < .05 ? 0 : d, n)}°`, bungkus = (d: number) => ((d + 540) % 360) - 180
export default function Waterpas() {
  const [mode, setMode] = useState<'pas' | 'busur' | 'tinggi'>('pas'), { g, ref, penjaga } = useGravitasi(), [tara, setTara] = useStored<Tara>('waterpas', NOL), [kunci, setKunci] = useState<[number, number, number] | null>(null), [nol, setNol] = useState<number | null>(null), [kal, setKal] = useState(false), lalu = useRef(false)
  useEffect(() => { layarMenyala(true); return () => void layarMenyala(false) }, [])
  const s = (kunci ?? g) && sudut(...(kunci ?? g)!), x = s ? s.x - tara.x : 0, y = s ? s.y - tara.y : 0, tepi = s ? bungkus(s.tepi - tara.tepi) : 0, kw = Math.round(tepi / 90) * 90, miring = tepi - kw, datar = Math.hypot(x, y), rata = !!s && (s.rebah ? datar : Math.abs(miring)) < .3
  useEffect(() => { if (rata && !lalu.current && !kunci && mode === 'pas') getar(true); lalu.current = rata }, [rata]) // eslint-disable-line
  return <><Pilih berjudul label="Alat" value={mode} on={m => { setMode(m); setKunci(null) }} opsi={[['pas', 'Waterpas'], ['busur', 'Busur sudut'], ['tinggi', 'Tinggi benda']]} />{penjaga}
    {mode === 'tinggi' ? <Tinggi ref0={ref} /> : s && <div className="kotak" data-testid="waterpas" data-rata={rata}>
      {mode === 'pas' ? (s.rebah ? <><svg viewBox="-110 -110 220 220" className="gelembung" aria-hidden><circle r={104} fill="var(--isian)" /><circle r={104} fill={rata ? 'var(--baik)' : 'var(--c)'} opacity={rata ? .9 : .55} /><circle r={30} fill="none" stroke="var(--tinta)" strokeWidth={2.5} /><path d="M-104 0H104M0-104V104" stroke="var(--tinta)" strokeWidth={1} opacity={.35} /><circle r={25} fill="var(--muka)" stroke="var(--tinta)" strokeWidth={2} style={{ transform: `translate(${Math.max(-1, Math.min(1, x / 8)) * 78}px, ${-Math.max(-1, Math.min(1, y / 8)) * 78}px)` }} /></svg><div className="nilai-besar">{dj(datar)}</div><p className="redup" style={{ textAlign: 'center' }}>{rata ? 'Rata' : `Kiri–kanan ${dj(x)}, atas–bawah ${dj(y)}`}</p></>
        : <><div className="tabung"><i style={{ left: `${50 + Math.max(-1, Math.min(1, miring / 8)) * 38}%`, background: rata ? 'var(--baik)' : undefined }} /></div><div className="nilai-besar">{dj(miring)}</div><p className="redup" style={{ textAlign: 'center' }}>{rata ? 'Lurus' : `${miring > 0 ? 'Sisi kanan' : 'Sisi kiri'} lebih tinggi. Kemiringan ${num(Math.abs(persen(miring)), 1)}%, atau ${num(Math.abs(persen(miring)) / 100 * 1000)} mm tiap meter`}</p></>)
        : <><svg viewBox="-110 -110 220 124" className="gelembung" style={{ width: '100%', maxWidth: 340 }} aria-hidden><path d="M-104 0A104 104 0 0 1 104 0Z" fill="var(--isian)" />{Array.from({ length: 37 }, (_, i) => { const a = (i * 5 * Math.PI) / 180, r = i % 18 === 0 ? 78 : i % 6 === 0 ? 84 : 92; return <path key={i} d={`M${-Math.cos(a) * 104} ${-Math.sin(a) * 104}L${-Math.cos(a) * r} ${-Math.sin(a) * r}`} stroke="var(--tinta)" strokeWidth={i % 6 ? 1 : 2.5} /> })}<path d="M0 0V-98" stroke="var(--cg, var(--c))" strokeWidth={5} strokeLinecap="round" style={{ transform: `rotate(${Math.max(-90, Math.min(90, nol === null ? tepi : bungkus(tepi - nol)))}deg)` }} /><circle r={7} fill="var(--tinta)" /></svg><div className="nilai-besar">{dj(Math.abs(nol === null ? tepi : bungkus(tepi - nol)))}</div><p className="redup" style={{ textAlign: 'center' }}>{nol === null ? 'Diukur dari tegak lurus' : 'Diukur dari garis yang kamu nolkan'}</p></>}
      <div className="aksi"><Btn ikon={kunci ? LockOpen : Lock} aria-pressed={!!kunci} onClick={() => { getar(); setKunci(kunci ? null : ref.current) }}>{kunci ? 'Lepas' : 'Tahan'}</Btn>{mode === 'busur' && <Btn jenis="utama" onClick={() => setNol(nol === null ? tepi : null)}>{nol === null ? 'Nolkan di sini' : 'Ukur dari tegak'}</Btn>}{mode === 'pas' && <Btn ikon={ArrowsClockwise} onClick={() => setKal(true)}>Kalibrasi</Btn>}</div></div>}
    {mode === 'pas' && <Catatan>Rebahkan HP di meja, atau tempelkan sisinya ke bingkai. {tara === NOL || (!tara.x && !tara.y && !tara.tepi) ? 'Belum dikalibrasi: hasilnya bisa meleset 1 derajat atau lebih, tergantung HP dan tonjolan kameranya.' : 'Sudah dikalibrasi. Ulangi kalau ganti casing.'}</Catatan>}
    {mode === 'busur' && <Catatan>Tempelkan sisi HP ke garis pertama, ketuk Nolkan, lalu tempelkan ke garis kedua.</Catatan>}
    <Lembar buka={kal} tutup={() => setKal(false)} judul="Kalibrasi">{kal && <Kalibrasi ref0={ref} tara={tara} jadi={t => { setTara(t); setKal(false) }} />}</Lembar></>
}
function Kalibrasi({ ref0, tara, jadi }: { ref0: React.RefObject<[number, number, number] | null>; tara: Tara; jadi: (t: Tara) => void }) {
  const [a, setA] = useState<ReturnType<typeof sudut> | null>(null), [sibuk, setSibuk] = useState(false), [salah, setSalah] = useState('')
  const rekam = async () => {
    setSibuk(true); setSalah(''); await new Promise(r => setTimeout(r, 700)) // Tunggu getaran ketukan hilang.
    const l: [number, number, number][] = []; for (let i = 0; i < 30; i++) { if (ref0.current) l.push(ref0.current); await new Promise(r => setTimeout(r, 40)) }
    setSibuk(false); if (!l.length) return setSalah('Sensor tidak terbaca.'); const m = [0, 1, 2].map(i => l.reduce((s, q) => s + q[i], 0) / l.length) as [number, number, number], s = sudut(...m); if (l.some(q => Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) > .25)) return setSalah('HP bergerak. Ulangi tanpa menyentuhnya.')
    getar(true); if (!a) return setA(s); if (a.rebah !== s.rebah) return setSalah('Posisinya harus sama seperti yang pertama, hanya diputar.')
    const c = a.rebah ? { ...tara, x: taraBalik(a.x, s.x).bias, y: taraBalik(a.y, s.y).bias } : { ...tara, tepi: taraBalik(bungkus(a.tepi - Math.round(a.tepi / 90) * 90), bungkus(s.tepi - Math.round(s.tepi / 90) * 90)).bias }
    if (Math.max(Math.abs(c.x), Math.abs(c.y), Math.abs(c.tepi)) > 8) return setSalah('Selisihnya terlalu besar. Pastikan HP diputar tepat setengah lingkaran di tempat yang sama.'); jadi(c)
  }
  return <><p>{a ? <><b>2 dari 2.</b> Putar HP setengah lingkaran di tempat yang sama persis, lalu ketuk lagi.</> : <><b>1 dari 2.</b> Taruh HP di permukaan apa pun yang tidak bergoyang. Tidak perlu rata. Bisa direbahkan, atau disandarkan pada sisinya.</>}</p>{salah && <Catatan awas>{salah}</Catatan>}<Btn jenis="utama" disabled={sibuk} onClick={rekam}>{sibuk ? 'Jangan disentuh' : a ? 'Sudah diputar' : 'Mulai'}</Btn><Btn jenis="polos" onClick={() => jadi(NOL)}>Hapus kalibrasi</Btn></>
}
function Tinggi({ ref0 }: { ref0: React.RefObject<[number, number, number] | null> }) {
  const [jrk, setJrk] = useStored('waterpas-jarak', 10), [atas, setAtas] = useState<number | null>(null), [bawah, setBawah] = useState<number | null>(null), [kini, setKini] = useState(0)
  const baca = () => { const q = ref0.current; return q ? (Math.asin(Math.max(-1, Math.min(1, -q[2] / Math.hypot(...q)))) * 180) / Math.PI : 0 }
  useEffect(() => { const id = setInterval(() => setKini(baca()), 100); return () => clearInterval(id) }, [])
  const t = atas !== null && bawah !== null ? tinggiBenda(jrk, atas, bawah) : null
  // Rentang: sudut meleset 1°, jarak meleset 2%.
  const g = t === null ? 0 : Math.hypot(tinggiBenda(jrk, atas! + 1, bawah!) - t, tinggiBenda(jrk, atas!, bawah! - 1) - t, t * .02)
  return <><Kolom label="Jarak dari kamu ke kaki benda" hint="Ukur dengan meteran atau langkah. Hasilnya hanya setepat jarak ini."><Desimal value={jrk} on={setJrk} akhiran="meter" /></Kolom><Kamera kendali={false} rasio="4 / 5"><Crosshair size={64} color="#fff" style={{ position: 'absolute', filter: 'drop-shadow(0 0 3px #000)' }} /><b style={{ position: 'absolute', bottom: 14, color: '#fff', fontSize: 24, textShadow: '0 0 6px #000' }}>{dj(kini)}</b></Kamera>
    <div className="aksi"><Btn jenis={atas === null ? 'utama' : ''} onClick={() => { getar(); setAtas(baca()) }}>{atas === null ? 'Kunci puncak' : `Puncak ${dj(atas)}`}</Btn><Btn jenis={atas !== null && bawah === null ? 'utama' : ''} onClick={() => { getar(); setBawah(baca()) }}>{bawah === null ? 'Kunci kaki' : `Kaki ${dj(bawah)}`}</Btn></div>
    {t !== null && (t > 0 ? <div className="kotak"><div className="nilai-besar" data-testid="tinggi">{num(t, 1)}<small>m</small></div><p className="redup" style={{ textAlign: 'center' }}>Perkiraan antara {num(Math.max(0, t - g), 1)} dan {num(t + g, 1)} meter</p></div> : <Catatan awas>Puncaknya harus lebih tinggi daripada kakinya. Kunci ulang keduanya.</Catatan>)}
    <Catatan>Arahkan tanda silang ke ujung atas, kunci, lalu ke bagian bawah yang menyentuh tanah, kunci. Paling teliti kalau jaraknya kira-kira sama dengan tinggi bendanya.</Catatan></>
}
