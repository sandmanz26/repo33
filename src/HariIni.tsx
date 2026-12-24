import { useHari } from './lib/hari'
import { ArrowRight, Check, Warning } from '@phosphor-icons/react'
import { pergi } from './lib/router'
import { useStored } from './lib/store'
import { dari, durasi, rp, selisih, tgl, ymd } from './lib/format'
import { selesai, siklus, type Haid, type Kebiasaan, type Log } from './lib/diri'
import { jatuhTempo, type Langganan } from './lib/uang'
import { catat } from './tools/kebiasaan-inti'
import { getar } from './lib/notif'
import type { Trx } from './tools/keuangan'
import type { Puasa } from './tools/puasa'
import type { Dek } from './tools/hafalan'
import type { Sesi } from './tools/fokus'

const kapan = (d: number) => (d === 0 ? 'hari ini' : d === 1 ? 'besok' : `${d} hari lagi`)
/** Menggabungkan data dari alat yang dipakai harian. Bagian yang belum pernah dipakai tidak ditampilkan. */
export function HariIni() {
  const h = useHari(), [kb] = useStored<Kebiasaan[]>('kebiasaan', []), [log, setLog] = useStored<Log>('kebiasaan-log', {}), [lg] = useStored<Langganan[]>('langganan', []), [trx] = useStored<Trx[]>('keu-trx', []), [ang] = useStored<Record<string, number>>('keu-anggaran', {}), [ps] = useStored<Puasa>('puasa', { aktif: null, riwayat: [] }), [dk] = useStored<Dek[]>('hafalan', []), [fk] = useStored<Sesi[]>('fokus-log', []), [hd] = useStored<Haid[]>('siklus', [])
  const rutin = kb.filter(k => !k.arsip && k.hari.includes(dari(h).getDay())), tagih = lg.filter(x => x.aktif).map(x => ({ ...x, d: selisih(h, jatuhTempo(x, h)) })).filter(x => x.d <= 7).sort((a, b) => a.d - b.d), bulanIni = trx.filter(x => x.t === 'keluar' && x.tgl.startsWith(h.slice(0, 7))), keluar = bulanIni.reduce((a, x) => a + x.n, 0), terbatas = bulanIni.filter(x => ang[x.kat] > 0).reduce((a, x) => a + x.n, 0), hariIni = trx.filter(x => x.t === 'keluar' && x.tgl === h).reduce((a, x) => a + x.n, 0), batas = Object.values(ang).reduce((a, b) => a + b, 0), kartu = dk.reduce((a, d) => a + d.kartu.filter(k => k.k.state !== 0 && ymd(new Date(k.k.due)) <= h).length, 0), fokus = fk.filter(s => ymd(new Date(s.t)) === h).reduce((a, s) => a + s.menit, 0), s = siklus(hd, h), [brankas] = useStored<unknown>('brankas', null), [cad] = useStored<string | null>('cadangan-terakhir', null), basi = (!!brankas || trx.length > 9 || dk.some(d => d.kartu.length > 9) || hd.length > 1) && (!cad || selisih(cad, h) > 30)
  const Kartu = ({ id, warna, judul, children }: { id: string; warna: string; judul: string; children: React.ReactNode }) => <section className={'kotak ' + warna}><button type="button" onClick={() => pergi('alat/' + id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 0, textAlign: 'left', minHeight: 32 }}><span style={{ display: 'flex', alignItems: 'center', gap: 9 }}><i style={{ width: 14, height: 14, background: 'var(--c)', borderRadius: 3 }} /><h2>{judul}</h2></span><ArrowRight size={20} weight="bold" /></button>{children}</section>
  const kosong = !rutin.length && !tagih.length && !trx.length && !ps.aktif && !dk.length && !fokus && !hd.length
  return <main className="rumah" style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}><header style={{ margin: 0 }}><h1>Hari ini</h1><span>{dari(h).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</span></header>
    {basi && <button type="button" className="catatan awas" style={{ textAlign: 'left', width: '100%' }} onClick={() => pergi('atur', true)}><Warning size={20} weight="fill" /><span>{cad ? `Cadangan terakhir ${tgl(cad)}.` : 'Datamu belum pernah dicadangkan.'} <b>Buat cadangan</b></span></button>}
    {kosong && <div className="kotak"><h2>Halaman ini terisi sendiri</h2><p className="redup">Begitu kamu memakai alat harian, ringkasannya muncul di sini. Mulai dari salah satu:</p><div className="aksi">{[['kebiasaan', 'Kebiasaan'], ['keuangan', 'Catat keuangan'], ['langganan', 'Pantau langganan'], ['hafalan', 'Kartu hafalan']].map(([id, n]) => <button type="button" className="btn" key={id} onClick={() => pergi('alat/' + id)}>{n}</button>)}</div></div>}
    {rutin.length > 0 && <Kartu id="kebiasaan" warna="kuning" judul={`Kebiasaan ${rutin.filter(k => selesai(k, log, h)).length}/${rutin.length}`}><div style={{ display: 'grid', gap: 8 }}>{rutin.map(k => { const ok = selesai(k, log, h), n = log[k.id]?.[h] ?? 0; return <button type="button" key={k.id} aria-pressed={ok} onClick={() => { getar(); setLog(o => catat(o, k, ymd())) }} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 50, padding: '6px 10px', borderRadius: 9, background: 'var(--isian)', textAlign: 'left', fontWeight: 600 }}><span style={{ flex: 'none', width: 34, height: 34, borderRadius: 17, border: '3px solid var(--c)', background: ok ? 'var(--c)' : 'transparent', color: 'var(--dc)', display: 'grid', placeItems: 'center' }}>{ok && <Check size={18} weight="bold" />}</span><span style={{ flex: 1 }}>{k.nama}</span>{k.target > 1 && <span className="redup">{n}/{k.target} {k.satuan}</span>}</button> })}</div></Kartu>}
    {ps.aktif && <Kartu id="puasa" warna="kuning" judul="Puasa berjalan"><p><b style={{ fontSize: 24 }}>{durasi((Date.now() - ps.aktif.mulai) / 1000)}</b> dari {ps.aktif.target} jam</p></Kartu>}
    {tagih.length > 0 && <Kartu id="langganan" warna="hijau" judul="Segera ditagih"><div className="rinci">{tagih.map(x => <div key={x.id}><span><b>{x.nama}</b>{x.coba && ' (masa coba)'} {x.d < 0 ? 'sudah habis' : kapan(x.d)}</span><span>{rp(x.harga)}</span></div>)}</div></Kartu>}
    {trx.length > 0 && <Kartu id="keuangan" warna="hijau" judul="Pengeluaran"><div className="rinci"><div><span>Hari ini</span><b>{rp(hariIni)}</b></div><div><span>Bulan ini</span><b>{rp(keluar)}</b></div></div>{batas > 0 && <><div className={'batang' + (terbatas > batas ? ' lewat' : '')}><i style={{ width: `${Math.min(100, (terbatas / batas) * 100)}%` }} /></div><p className="redup">{terbatas > batas ? `Lewat anggaran ${rp(terbatas - batas)}` : `Sisa anggaran ${rp(batas - terbatas)}`}</p></>}</Kartu>}
    {dk.length > 0 && <Kartu id="hafalan" warna="kuning" judul="Hafalan"><p>{kartu ? `${kartu} kartu perlu diulang hari ini.` : 'Tidak ada yang jatuh tempo.'}</p></Kartu>}
    {fokus > 0 && <Kartu id="fokus" warna="kuning" judul="Fokus"><p>{fokus} menit hari ini.</p></Kartu>}
    {s.berikut && <Kartu id="siklus" warna="kuning" judul="Siklus"><p>Hari ke-{s.hariKe}. {selisih(h, s.berikut) >= 0 ? `Perkiraan berikutnya ${kapan(selisih(h, s.berikut))}.` : `Lewat ${-selisih(h, s.berikut)} hari dari perkiraan.`}</p></Kartu>}
  </main>
}
