import { useEffect, useRef, useState } from 'react'
import { Heartbeat } from '@phosphor-icons/react'
import { Btn, Catatan, Kosong, Pilih } from '../ui/kit'
import { Kamera, type KameraRef } from '../ui/kamera'
import { detak, sepakat, type Cuplik } from '../lib/sinyal'
import { sisipkan, uid, useStored } from '../lib/store'
import { jam, num, tgl, ymd } from '../lib/format'
import { ctx2d, kanvas } from '../lib/image'
import { getar, layarMenyala } from '../lib/notif'
import { terhapus } from '../ui/dialog'

interface Ukur { id: string; t: number; bpm: number; saat: string }
const SAAT = ['Istirahat', 'Bangun tidur', 'Setelah olahraga'], LAMA = 30
/** Jari menutup lensa: gambar merah merata. Warna lain berarti jari bergeser. */
export function jariMenutup(d: Uint8ClampedArray) { let r = 0, g = 0, b = 0, rr = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; rr += d[i] * d[i] } r /= n; g /= n; b /= n; return { r, g, tutup: r > 60 && r > g * 1.6 && r > b * 1.4 && Math.sqrt(Math.max(0, rr / n - r * r)) < 46 } }
function Mengukur({ jadi, batal }: { jadi: (bpm: number) => void; batal: () => void }) {
  const cam = useRef<KameraRef>(null), [s, setS] = useState({ tutup: false, kemajuan: 0, bpm: null as number | null, gel: [] as number[], obor: true, ragu: false }), selesai = useRef(jadi); selesai.current = jadi
  useEffect(() => {
    layarMenyala(true); let hidup = true, id = 0, mulai = 0, tampil = 0; const c = kanvas(40, 30), x = ctx2d(c, true), M: Cuplik[] = [], H: Cuplik[] = [], hasil: { bpm: number; mutu: number }[] = [], angka: number[] = []
    const olah = (t: number) => {
      const v = cam.current?.video(); if (!v?.videoWidth) return; x.drawImage(v, 0, 0, 40, 30); const j = jariMenutup(x.getImageData(0, 0, 40, 30).data)
      if (!j.tutup) { if (M.length) { M.length = H.length = hasil.length = angka.length = 0; mulai = 0 } if (t - tampil > 200) { tampil = t; setS(o => ({ ...o, tutup: false, kemajuan: 0, bpm: null, gel: [] })) } return }
      if (!mulai) mulai = t; if (t - mulai < 1500) return // Kamera menyesuaikan terang setelah jari menempel.
      M.push({ t, n: j.r }); H.push({ t, n: j.g }); if (t - tampil < 500) return; tampil = t
      const jenuh = M.slice(-60).reduce((a, q) => a + q.n, 0) / Math.min(60, M.length) > 248, d = detak(jenuh ? H : M); if (d) { hasil.push(d); const q = sepakat(hasil); if (q) angka.push(q) } const lama = (t - mulai) / 1000, bpm = angka.at(-1) ?? null
      setS({ tutup: true, kemajuan: Math.min(1, lama / LAMA), bpm, gel: d?.gel ?? [], obor: true, ragu: lama > 18 && !angka.length })
      if (lama >= LAMA && angka.length >= 6) { hidup = false; getar(true); const u = [...angka].slice(-20).sort((a, b) => a - b); selesai.current(u[u.length >> 1]) }
    }
    const loop = () => { if (!hidup) return; const v = cam.current?.video(); olah(performance.now()); if (v && 'requestVideoFrameCallback' in v) v.requestVideoFrameCallback(loop); else id = window.setTimeout(loop, 33) }; id = window.setTimeout(loop, 300)
    return () => { hidup = false; clearTimeout(id); layarMenyala(false) }
  }, [])
  const mx = Math.max(...s.gel.map(Math.abs), 1e-6)
  return <div className="kotak"><div style={{ display: 'grid', gridTemplateColumns: '96px 1fr', gap: 14, alignItems: 'center' }}><Kamera ref={cam} kendali={false} rasio="1" ukuran={320} gaya={{ borderRadius: 48 }} siap={async m => { if (m.torch) await cam.current?.senter(true); else setS(o => ({ ...o, obor: false })) }} /><div><p style={{ fontWeight: 650, fontSize: 18 }}>{!s.tutup ? 'Tutup lensa kamera dan senter dengan ujung jari' : s.ragu ? 'Sinyalnya lemah. Tekan lebih pelan.' : 'Tahan, jangan bergerak'}</p>{!s.obor && <p className="redup">Kamera ini tanpa senter. Cari tempat yang sangat terang.</p>}</div></div>
    <div className="nilai-besar" data-testid="bpm">{s.bpm ?? '–'}<small>bpm</small></div><svg viewBox="0 0 300 80" style={{ width: '100%', height: 90 }} aria-hidden><polyline points={s.gel.map((v, i) => `${(i / Math.max(1, s.gel.length - 1)) * 300},${40 - (v / mx) * 34}`).join(' ')} fill="none" stroke="var(--cg, var(--c))" strokeWidth={3} strokeLinejoin="round" /></svg><div className="batang"><i style={{ width: `${s.kemajuan * 100}%` }} /></div><Btn onClick={batal}>Batal</Btn></div>
}
export default function DetakJantung() {
  const [l, setL] = useStored<Ukur[]>('detak', []), [saat, setSaat] = useStored('detak-saat', SAAT[0]), [ukur, setUkur] = useState(false), [baru, setBaru] = useState<number | null>(null), rutin = l.filter(x => x.saat === saat).slice(-14), [a, b] = [Math.min(...rutin.map(x => x.bpm)) - 5, Math.max(...rutin.map(x => x.bpm)) + 5]
  return <>{ukur ? <Mengukur batal={() => setUkur(false)} jadi={bpm => { setUkur(false); setBaru(bpm); setL(o => [...o, { id: uid(), t: Date.now(), bpm, saat }].slice(-1000)) }} /> : <div className="kotak">{baru !== null && <><div className="nilai-besar">{baru}<small>bpm</small></div><p className="redup" style={{ textAlign: 'center' }}>{saat}, baru saja</p></>}<Pilih label="Diukur saat" value={saat} on={setSaat} opsi={SAAT.map(x => [x, x] as const)} /><Btn jenis="utama" ikon={Heartbeat} onClick={() => { setBaru(null); setUkur(true) }}>{baru === null ? 'Ukur dengan jari' : 'Ukur lagi'}</Btn></div>}
    <Catatan awas>Bukan alat kesehatan dan tidak untuk mendiagnosis, mengobati, atau memantau penyakit. Kalau dada nyeri, sesak, atau pingsan, jangan mengukur: telepon 119.</Catatan>
    {rutin.length > 1 && <div className="kotak"><h2>{saat}</h2><svg viewBox="0 0 320 130" style={{ width: '100%' }} role="img" aria-label={`Riwayat detak ${saat}`}>{[b - 5, a + 5].map(v => <g key={v}><line x1={30} x2={320} y1={120 - ((v - a) / (b - a)) * 110} y2={120 - ((v - a) / (b - a)) * 110} stroke="var(--garis)" /><text x={0} y={124 - ((v - a) / (b - a)) * 110} fontSize={12} fill="var(--tinta)">{v}</text></g>)}<polyline points={rutin.map((x, i) => `${40 + (i / (rutin.length - 1)) * 270},${120 - ((x.bpm - a) / (b - a)) * 110}`).join(' ')} fill="none" stroke="var(--cg, var(--c))" strokeWidth={3} />{rutin.map((x, i) => <circle key={x.id} cx={40 + (i / (rutin.length - 1)) * 270} cy={120 - ((x.bpm - a) / (b - a)) * 110} r={5} fill="var(--c)" stroke="var(--tinta)" strokeWidth={1.5} />)}</svg><p className="redup">Rata-rata {num(rutin.reduce((q, x) => q + x.bpm, 0) / rutin.length)} bpm dari {rutin.length} pengukuran.</p></div>}
    {l.length ? <div className="kotak"><h2>Riwayat</h2><ul className="daftar">{[...l].reverse().slice(0, 60).map(x => <li key={x.id}><span className="utama-b"><b>{x.bpm} bpm</b><small>{x.saat}, {tgl(ymd(new Date(x.t)), { day: 'numeric', month: 'short' })} {jam(x.t)}</small></span><Btn kecil jenis="polos" onClick={() => { const i = l.indexOf(x); setL(o => o.filter(y => y.id !== x.id)); terhapus('Dihapus', () => setL(o => sisipkan(o, x, i))) }}>Hapus</Btn></li>)}</ul></div> : !ukur && <Kosong ikon={Heartbeat} judul="Duduk tenang dua menit dulu">Tangan yang dingin membuat denyutnya sulit terbaca. Hangatkan jari kalau perlu.</Kosong>}
    <p className="redup kecil-teks">Kamera membaca perubahan warna tipis di ujung jari setiap jantung memompa. Dibanding alat medis, biasanya selisih beberapa denyut saat diam, dan tidak bisa diandalkan saat bergerak atau detaknya tidak teratur.</p></>
}
