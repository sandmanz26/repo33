import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from '@phosphor-icons/react'
import { Btn, Catatan, Geser, Hasil, Pilih, useKerja } from '../ui/kit'
import { useStored } from '../lib/store'
import { campur, SUARA, type NamaSuara } from '../lib/audio'
import { durasi } from '../lib/format'
import type { Berkas } from '../lib/files'
import { kabar } from '../ui/dialog'
import { native } from '../lib/files'
import { Hp } from '../lib/hp'

type Racik = Partial<Record<NamaSuara, number>>
const PRESET: [string, Racik][] = [['Hujan di tenda', { hujan: .85, angin: .3 }], ['Tepi pantai', { ombak: .9, angin: .2 }], ['Kemah', { api: .8, sungai: .35, angin: .15 }], ['Tidur bayi', { cokelat: .8, kipas: .5 }], ['Fokus', { merahmuda: .5, hujan: .4 }]]
/* Diputar sebagai satu berkas audio berulang (bukan Web Audio) supaya tetap berbunyi saat layar terkunci. */
let pemutar: HTMLAudioElement | null = null, alamat = '', akhir: number | null = null, jam = 0, latar = false
/* Di Android, layanan dengan notifikasi mencegah sistem membekukan aplikasi saat layar mati. */
const nyalakanLatar = async (judul: string) => { if (!native) return; latar = true; await Hp.layananMulai({ jenis: 'putar', judul }).catch(() => { latar = false }) }
const matikanLatar = () => { if (latar) { latar = false; Hp.layananHenti({ jenis: 'putar' }).catch(() => {}) } }
if (native) Hp.addListener('berhenti', () => { if (latar) { latar = false; pemutar?.pause(); aturMati(null) } }).catch(() => {})
const judulRacik = (x: Racik) => (Object.keys(x) as NamaSuara[]).filter(n => x[n]! > 0).map(n => SUARA[n]).join(' + ')
/* Pengatur waktu ikut di luar komponen: orang menyalakannya lalu pergi, dan tetap harus mati sendiri. */
function aturMati(t: number | null) {
  akhir = t; clearInterval(jam); if (pemutar) pemutar.volume = 1
  if (t) jam = window.setInterval(() => { const s = t - Date.now(); if (!pemutar) return; if (s <= 0) { pemutar.pause(); matikanLatar(); aturMati(null) } else if (s < 20_000) pemutar.volume = s / 20_000 }, 1000)
}
export default function SuaraLatar() {
  const [r, setR] = useStored<Racik>('suara', { hujan: .8 }), [main, setMain] = useState(() => !!pemutar && !pemutar.paused), [mnt, setMnt] = useState(0), [, tik] = useState(0), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), pertama = useRef(true), ada = Object.values(r).some(v => v! > 0)
  const putar = async (x: Racik) => { const b = campur(x); pemutar ??= new Audio(); pemutar.loop = true; const u = URL.createObjectURL(b); pemutar.src = u; if (alamat) URL.revokeObjectURL(alamat); alamat = u; await pemutar.play(); if ('mediaSession' in navigator) { navigator.mediaSession.metadata = new MediaMetadata({ title: judulRacik(x), artist: 'Laci' }); navigator.mediaSession.setActionHandler('pause', () => { pemutar?.pause(); setMain(false) }); navigator.mediaSession.setActionHandler('play', () => { pemutar?.play(); setMain(true) }) } }
  const nyala = () => k.jalan('Meracik suara', async () => { try { await putar(r) } catch { throw new Error('Suara tidak bisa diputar. Coba ketuk sekali lagi.') } setMain(true); nyalakanLatar(judulRacik(r)); aturMati(mnt ? Date.now() + mnt * 6e4 : null) }), mati = () => { pemutar?.pause(); matikanLatar(); setMain(false); aturMati(null) }
  useEffect(() => { if (pertama.current) { pertama.current = false; return } setJadi([]); if (!main) return; if (!ada) return mati(); const id = setTimeout(() => putar(r).catch(() => {}), 350); return () => clearTimeout(id) }, [r]) // eslint-disable-line
  useEffect(() => { const id = setInterval(() => { tik(x => x + 1); setMain(!!pemutar && !pemutar.paused) }, 1000); return () => clearInterval(id) }, [])
  return <><div className="kotak">{k.bar ?? <Btn jenis="utama" ikon={main ? Pause : Play} disabled={!ada} onClick={main ? mati : nyala}>{main ? (akhir ? `Berhenti (mati dalam ${durasi((akhir - Date.now()) / 1000)})` : 'Berhenti') : 'Putar'}</Btn>}
      <Pilih label="Mati otomatis" value={mnt} on={v => { setMnt(v); if (main) { aturMati(v ? Date.now() + v * 6e4 : null); kabar(v ? `Akan mati dalam ${v} menit` : 'Diputar terus') } }} opsi={[[0, 'Terus'], [15, '15 mnt'], [30, '30 mnt'], [60, '1 jam'], [120, '2 jam']]} /></div>
    <Pilih label="Racikan siap pakai" value={PRESET.find(p => JSON.stringify(p[1]) === JSON.stringify(r))?.[0] ?? ''} on={n => setR(PRESET.find(p => p[0] === n)![1])} opsi={PRESET.map(p => [p[0], p[0]] as const)} />
    <div className="kotak"><h2>Racik sendiri</h2>{(Object.keys(SUARA) as NamaSuara[]).map(n => <Geser key={n} label={SUARA[n]} value={r[n] ?? 0} on={v => setR(o => ({ ...o, [n]: v }))} min={0} max={1} step={.05} tampil={r[n] ? `${Math.round(r[n]! * 100)}%` : 'mati'} />)}<Btn onClick={() => setR({})}>Kosongkan</Btn></div>
    <Catatan>Untuk bayi, taruh HP jauh dari kasur dan pakai volume pelan.</Catatan>
    <Btn disabled={!ada} onClick={() => setJadi([{ name: 'suara-latar.wav', blob: campur(r) }])}>Simpan racikan jadi berkas audio</Btn><Hasil files={jadi} dari="suara-latar" /></>
}
