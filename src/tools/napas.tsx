import { useEffect, useRef, useState } from 'react'
import { Btn, Kolom, Langkah, Pilih, Saklar } from '../ui/kit'
import { useStored } from '../lib/store'
import { durasi } from '../lib/format'
import { bip, audioCtx } from '../lib/audio'
import { getar, layarMenyala } from '../lib/notif'

const POLA = { koheren: ['Teratur', [5.5, 0, 5.5, 0], 'Menenangkan detak jantung. Cocok kapan saja.'], n478: ['4-7-8', [4, 7, 8, 0], 'Untuk menjelang tidur.'], kotak: ['Kotak', [4, 4, 4, 4], 'Untuk fokus sebelum rapat atau ujian.'], desah: ['Desah', [3, 1, 6, 0], 'Tarik dua kali lewat hidung, buang panjang. Cepat meredakan tegang.'] } as const
const KATA = ['Tarik', 'Tahan', 'Buang', 'Tahan']
export default function Napas() {
  const [p, setP] = useStored<keyof typeof POLA>('napas', 'koheren'), [mnt, setMnt] = useStored('napas-menit', 3), [bunyi, setBunyi] = useState(false), [mulai, setMulai] = useState<number | null>(null), [, tik] = useState(0), dulu = useRef(-1), f = POLA[p][1], siklus = f.reduce<number>((a, b) => a + b, 0)
  const t = mulai ? (Date.now() - mulai) / 1000 : 0, x = t % siklus; let i = 0, ac = 0; while (i < 3 && ac + f[i] <= x) ac += f[i++]; const u = f[i] ? (x - ac) / f[i] : 0, e = (1 - Math.cos(Math.PI * u)) / 2, skala = !mulai ? .55 : i === 0 ? .45 + .55 * e : i === 1 ? 1 : i === 2 ? 1 - .55 * e : .45, habis = t >= Math.ceil((mnt * 60) / siklus) * siklus
  useEffect(() => () => { layarMenyala(false) }, [])
  useEffect(() => { if (!mulai) return; let id = 0; const l = () => { tik(n => n + 1); id = requestAnimationFrame(l) }; id = requestAnimationFrame(l); return () => cancelAnimationFrame(id) }, [mulai])
  useEffect(() => { if (!mulai) return; if (habis) { setMulai(null); layarMenyala(false); getar(true); return } if (dulu.current !== i) { dulu.current = i; getar(i === 0); if (bunyi) bip([330, 392, 262, 294][i], .5, .15) } })
  return <><div className="kotak"><div style={{ height: 'min(320px, 82vw)', display: 'grid', placeItems: 'center', position: 'relative' }} aria-live="off"><div style={{ position: 'absolute', width: 'min(290px, 74vw)', aspectRatio: 1, borderRadius: '50%', border: '3px solid var(--garis)' }} /><div style={{ width: 'min(290px, 74vw)', aspectRatio: 1, borderRadius: '50%', background: 'var(--c)', transform: `scale(${skala})` }} /><div style={{ position: 'absolute', textAlign: 'center', color: 'var(--dc)' }}><div style={{ fontSize: 30, fontWeight: 750 }}>{mulai ? KATA[i] : POLA[p][0]}</div>{mulai && <b style={{ fontSize: 20 }}>{Math.max(1, Math.ceil(f[i] - (x - ac)))}</b>}</div></div>
      <p className="redup" style={{ textAlign: 'center' }}>{mulai ? `Sisa ${durasi(Math.ceil((mnt * 60) / siklus) * siklus - t)}` : POLA[p][2]}</p><Btn jenis="utama" onClick={() => { if (mulai) { setMulai(null); layarMenyala(false) } else { audioCtx(); dulu.current = -1; setMulai(Date.now()); layarMenyala(true) } }}>{mulai ? 'Berhenti' : 'Mulai'}</Btn></div>
    {!mulai && <><Pilih label="Pola napas" value={p} on={setP} opsi={(Object.keys(POLA) as (keyof typeof POLA)[]).map(k => [k, POLA[k][0]] as const)} /><div className="kotak"><Kolom baris label="Lama"><Langkah label="lama latihan" value={mnt} on={setMnt} min={1} max={30} akhiran=" mnt" /></Kolom><Saklar label="Nada pergantian" value={bunyi} on={setBunyi} /></div><p className="redup">Berhenti dan bernapas biasa kalau merasa pusing.</p></>}</>
}
