import { useEffect, useState } from 'react'
import { Pause, Play, Stop } from '@phosphor-icons/react'
import { Btn, BtnTahan, Catatan } from './kit'
import { jedaRute, lama, lanjutRute, useRute, type Kerja } from '../lib/rekam-rute'
import { native } from '../lib/files'
import { kabar } from './dialog'
import type { LL, Titik } from '../lib/geo'
import { keMeter } from '../lib/geo'

/** Rekaman rute yang sedang jalan milik alat ini, digambar ulang tiap detik. */
export function useKerjaRute(alat: string): Kerja | null { const k = useRute(alat), [, t] = useState(0); useEffect(() => { if (!k?.sejak) return; const id = setInterval(() => t(x => x + 1), 1000); return () => clearInterval(id) }, [k, k?.sejak]); return k }
export const detikRute = (k: Kerja) => lama(k) / 1000
export function KendaliRute({ k, judul, selesai, tahan }: { k: Kerja; judul: string; selesai: () => void; /** Selesai harus ditahan. */ tahan?: boolean }) {
  return <>{k.salah && <Catatan awas>{k.salah}</Catatan>}{k.sejak && !k.salah && !k.rute.titik.length && <p className="redup" style={{ textAlign: 'center' }}>Mencari sinyal GPS. Lebih cepat di tempat terbuka.</p>}
    <div className="aksi"><Btn ikon={k.sejak ? Pause : Play} onClick={() => (k.sejak ? jedaRute() : lanjutRute(judul).catch(e => kabar(e.message, true)))}>{k.sejak ? 'Jeda' : 'Lanjut'}</Btn>{tahan ? <BtnTahan jenis="utama" ikon={Stop} on={selesai}>Tahan untuk selesai</BtnTahan> : <Btn jenis="utama" ikon={Stop} onClick={selesai}>Selesai</Btn>}</div>
    <p className="redup kecil-teks">{native ? 'Tetap merekam saat layar mati. Hentikan dari sini atau dari notifikasi.' : 'Di browser, layar harus tetap menyala dan halaman ini terbuka. Aplikasi Android bisa merekam dengan layar mati.'}</p></>
}
/** Bentuk rute tanpa peta dasar, karena peta butuh internet. */
export function PetaGaris({ ps, tutup, tinggi = 220, sudut }: { ps: (LL & Partial<Pick<Titik, 'putus'>>)[]; tutup?: boolean; tinggi?: number; sudut?: boolean }) {
  if (ps.length < 1) return null
  const o = ps[0], m = ps.map(p => keMeter(p, o)), xs = m.map(p => p[0]), ys = m.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = 340, s = Math.min((W - 36) / Math.max(4, x1 - x0), (tinggi - 48) / Math.max(4, y1 - y0)), X = (x: number) => W / 2 + (x - (x0 + x1) / 2) * s, Y = (y: number) => (tinggi - 14) / 2 - (y - (y0 + y1) / 2) * s
  const d = m.map((p, i) => `${i && !ps[i].putus ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('') + (tutup && ps.length > 2 ? 'Z' : ''), kira = 70 / s, p = 10 ** Math.floor(Math.log10(kira)), sk = [5, 2, 1].map(k => k * p).find(k => k <= kira) ?? p
  return <svg viewBox={`0 0 ${W} ${tinggi}`} className="peta-garis" role="img" aria-label={tutup ? 'Bentuk lahan' : 'Bentuk rute'}><path d={d} fill={tutup ? 'var(--c)' : 'none'} fillOpacity={.25} stroke="var(--cg, var(--c))" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
    {sudut ? m.map((q, i) => <g key={i}><circle cx={X(q[0])} cy={Y(q[1])} r={9} fill="var(--tinta)" /><text x={X(q[0])} y={Y(q[1]) + 4} fontSize={11} fontWeight={700} textAnchor="middle" fill="var(--muka)">{i + 1}</text></g>) : <><circle cx={X(m[0][0])} cy={Y(m[0][1])} r={6} fill="var(--muka)" stroke="var(--tinta)" strokeWidth={3} />{m.length > 1 && !tutup && <circle cx={X(m.at(-1)![0])} cy={Y(m.at(-1)![1])} r={7} fill="var(--tinta)" />}</>}
    <path d={`M12 ${tinggi - 14}v5h${(sk * s).toFixed(1)}v-5`} fill="none" stroke="var(--tinta)" strokeWidth={2} /><text x={18 + sk * s} y={tinggi - 8} fontSize={12} fill="var(--tinta)">{sk >= 1000 ? sk / 1000 + ' km' : sk + ' m'}</text><text x={W - 12} y={18} fontSize={12} fontWeight={700} textAnchor="end" fill="var(--tinta)">U ↑</text></svg>
}
