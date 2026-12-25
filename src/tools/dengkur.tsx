import { useEffect, useRef, useState } from 'react'
import { Moon, Play, Stop, Trash } from '@phosphor-icons/react'
import { Angka2, Btn, Catatan, IkonBtn, Kosong, Pilih } from '../ui/kit'
import { kecerahan, mikrofonMentah } from '../lib/hp'
import { PendengarTidur, kelompokDengkur, type Kejadian } from '../lib/sinyal'
import { simpanMedia, useMedia } from '../lib/media'
import { sisipkan, uid, useStored } from '../lib/store'
import { wav } from '../lib/audio'
import { layarMenyala } from '../lib/notif'
import { durasi, jam, num, tgl, ymd } from '../lib/format'
import { kabar, terhapus } from '../ui/dialog'

interface Malam { id: string; mulai: number; akhir: number; kelompok: { mulai: number; akhir: number; n: number }[]; bunyi: number; klip: { t: number; k: string; dengkur: boolean }[]; posisi: string }
const POSISI = ['Tidak dicatat', 'Miring', 'Telentang', 'Bantal tinggi', 'Pelega hidung']
function Klip({ k, t, dengkur }: { k: string; t: number; dengkur: boolean }) { const u = useMedia(k); return <li><Play size={18} /><span className="utama-b"><b>{jam(t)}</b><small>{dengkur ? 'Dengkur' : 'Bunyi lain'}</small></span><audio src={u || undefined} controls preload="none" style={{ height: 40, maxWidth: 190 }} /></li> }
export default function Dengkur() {
  const [l, setL] = useStored<Malam[]>('dengkur', []), [tunda, setTunda] = useStored('dengkur-tunda', 15), [posisi, setPosisi] = useStored('dengkur-posisi', POSISI[0]), [on, setOn] = useState(false), [gelap, setGelap] = useState(true), [buka, setBuka] = useState<string | null>(null), [, tik] = useState(0), st = useRef<{ henti: () => void; mulai: number; dengar: PendengarTidur | null; klip: Promise<{ t: number; k: string }>[]; } | null>(null), x = l.find(m => m.id === buka)
  const bereskan = () => { st.current?.henti(); st.current = null; layarMenyala(false); kecerahan(-1) }
  useEffect(() => bereskan, []) // eslint-disable-line
  useEffect(() => { if (!on) return; const id = setInterval(() => tik(q => q + 1), 5000); return () => clearInterval(id) }, [on])
  const nyala = async () => {
    const mulai = Date.now(), FS = 16_000; let d: PendengarTidur | null = null, cincin: Float32Array = new Float32Array(FS * 9), w = 0, menunggu = 0, klipLalu = 0, z = [0, 0, 0, 0], sisaKlip = 24; const klip: Promise<{ t: number; k: string }>[] = []
    try {
      const m = await mikrofonMentah((b, rate) => {
        if (cincin.length !== Math.round(rate * 9)) { cincin = new Float32Array(Math.round(rate * 9)); w = 0 }
        // Dua penyaring satu kutub: buang di bawah 80 Hz, lalu ambil di bawah 800 Hz. Dengkur hampir seluruhnya ada di pita itu.
        const a = 1 - Math.exp((-2 * Math.PI * 80) / rate), c = 1 - Math.exp((-2 * Math.PI * 800) / rate); let e = 0, r = 0
        for (let i = 0; i < b.length; i++) { const v = b[i]; cincin[w] = v; w = (w + 1) % cincin.length; z[0] += a * (v - z[0]); const t = v - z[0]; e += t * t; z[1] += c * (t - z[1]); z[2] += c * (z[1] - z[2]); r += z[2] * z[2] }
        const t = Date.now(); if (t - mulai < tunda * 6e4) return; d ??= st.current ? (st.current.dengar = new PendengarTidur()) : new PendengarTidur()
        const k = d.masuk(t, 10 * Math.log10(e / b.length + 1e-10), Math.min(1, r / (e + 1e-12)))
        if (k && k.puncak > 14 && !menunggu && sisaKlip > 0 && t - klipLalu > 8 * 6e4) menunggu = t
        if (menunggu && t - menunggu > 5000) { const s = new Float32Array(cincin.length); s.set(cincin.subarray(w)); s.set(cincin.subarray(0, w), cincin.length - w); const mx = Math.max(...Array.from({ length: Math.ceil(s.length / 400) }, (_, i) => Math.abs(s[i * 400] || 0)), .02), g = Math.min(12, .7 / mx); for (let i = 0; i < s.length; i++) s[i] = Math.max(-1, Math.min(1, s[i] * g)); const tk = menunggu - 4000; klip.push(simpanMedia(wav([s], rate)).then(q => ({ t: tk, k: q }))); klipLalu = t; menunggu = 0; sisaKlip-- }
      }, 800, FS)
      st.current = { henti: m.henti, mulai, dengar: null, klip }; setOn(true); setGelap(true); layarMenyala(true); kecerahan(0)
    } catch (e) { kabar((e as Error).message, true) }
  }
  const mati = async () => {
    const s = st.current; if (!s) return; const ks: Kejadian[] = s.dengar?.kejadian ?? []; bereskan(); setOn(false); const g = kelompokDengkur(ks), klip = (await Promise.allSettled(s.klip)).flatMap(q => (q.status === 'fulfilled' ? [q.value] : []))
    if (Date.now() - s.mulai < 60_000) return kabar('Kurang dari semenit, tidak disimpan.'); const m: Malam = { id: uid(), mulai: s.mulai, akhir: Date.now(), kelompok: g, bunyi: ks.length, klip: klip.map(q => ({ ...q, dengkur: g.some(v => q.t + 9000 >= v.mulai && q.t <= v.akhir) })), posisi }; setL(o => [...o, m]); setBuka(m.id)
  }
  const menit = (m: Malam) => m.kelompok.reduce((a, g) => a + (g.akhir - g.mulai), 0) / 6e4, lama = (m: Malam) => (m.akhir - m.mulai) / 1000
  if (on && gelap) return <div className="malam" onClick={() => setGelap(false)} role="button" tabIndex={0} aria-label="Layar malam, ketuk untuk membuka"><b>{jam(Date.now())}</b><span>Mendengarkan. Ketuk untuk membuka.</span></div>
  if (x) { const T = lama(x) * 1000, pr = (menit(x) * 60 / lama(x)) * 100; return <><Angka2 data={[['Mendengkur', `${num(menit(x))} menit`, 'besar'], ['Dari tidur', `${num(pr)}%`], ['Direkam', durasi(lama(x))]]} /><div className="kotak"><h2>{tgl(ymd(new Date(x.mulai)), { weekday: 'long', day: 'numeric', month: 'long' })}</h2><svg viewBox="0 0 320 60" style={{ width: '100%' }} role="img" aria-label="Kapan mendengkur"><rect width={320} height={34} rx={5} fill="var(--isian)" />{x.kelompok.map((g, i) => <rect key={i} x={((g.mulai - x.mulai) / T) * 320} width={Math.max(2, ((g.akhir - g.mulai) / T) * 320)} height={34} rx={2} fill="var(--c)" />)}<text y={54} fontSize={12} fill="var(--tinta)">{jam(x.mulai)}</text><text x={320} y={54} fontSize={12} textAnchor="end" fill="var(--tinta)">{jam(x.akhir)}</text></svg><Pilih label="Malam itu" value={x.posisi} on={p => setL(o => o.map(m => (m.id === x.id ? { ...m, posisi: p } : m)))} opsi={POSISI.map(p => [p, p] as const)} />{x.klip.length > 0 ? <ul className="daftar">{x.klip.map(q => <Klip key={q.k} {...q} />)}</ul> : <p className="redup">Tidak ada bunyi menonjol yang direkam.</p>}</div><Catatan>Kalau sering terbangun tersedak, napas terhenti menurut orang lain, atau mengantuk berat di siang hari, periksakan ke dokter. Alat ini tidak bisa mendeteksi henti napas.</Catatan><Btn onClick={() => setBuka(null)}>Kembali</Btn></> }
  const banding = POSISI.slice(1).map(p => [p, l.filter(m => m.posisi === p)] as const).filter(q => q[1].length)
  return <><div className="kotak">{on ? <><p style={{ textAlign: 'center', fontSize: 19, fontWeight: 650 }}>Mendengarkan sejak {jam(st.current?.mulai ?? Date.now())}</p><Btn ikon={Moon} onClick={() => setGelap(true)}>Gelapkan layar</Btn><Btn jenis="utama" ikon={Stop} onClick={mati}>Sudah bangun</Btn></> : <><Pilih label="Mulai mendengar setelah" value={tunda} on={setTunda} opsi={[[0, 'Langsung'], [15, '15 mnt'], [30, '30 mnt'], [45, '45 mnt']]} /><Pilih label="Malam ini tidur" value={posisi} on={setPosisi} opsi={POSISI.map(p => [p, p] as const)} /><Btn jenis="utama" ikon={Moon} onClick={nyala}>Mulai tidur</Btn></>}</div>
    {!on && <Catatan>Sambungkan pengisi daya dan taruh HP di meja dekat kasur, layar ke bawah. Layarnya tetap menyala gelap semalaman; kalau dikunci, rekamannya berhenti. Dengkur pasangan ikut terhitung.</Catatan>}
    {banding.length > 1 && <div className="kotak"><h2>Bandingkan</h2><div className="rinci">{banding.map(([p, m]) => <div key={p}><span>{p}, {m.length} malam</span><b>{num(m.reduce((a, q) => a + (menit(q) * 60) / lama(q), 0) / m.length * 100)}% tidur</b></div>)}</div></div>}
    {l.length ? <div className="kotak"><h2>Riwayat</h2><ul className="daftar">{[...l].reverse().map(m => <li key={m.id}><button type="button" className="utama-b" onClick={() => setBuka(m.id)}><b>{tgl(ymd(new Date(m.mulai)), { weekday: 'short', day: 'numeric', month: 'short' })}</b><small>{durasi(lama(m))}{m.posisi !== POSISI[0] && `, ${m.posisi.toLowerCase()}`}</small></button><span className="nilai">{num(menit(m))} mnt</span><IkonBtn ikon={Trash} label="Hapus malam ini" onClick={() => { const i = l.indexOf(m); setL(o => o.filter(q => q.id !== m.id)); terhapus('Dihapus', () => setL(o => sisipkan(o, m, i))) }} /></li>)}</ul></div> : !on && <Kosong ikon={Moon} judul="Apakah kamu mendengkur?">Laci mendengarkan semalaman dan menyimpan potongan bunyi yang menonjol saja, di HP ini.</Kosong>}</>
}
