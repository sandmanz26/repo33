import { useEffect, useState } from 'react'
import { Camera, CheckSquareOffset, Copy, FilePdf, NotePencil, PencilSimple, Plus, Signature, Trash } from '@phosphor-icons/react'
import { AmbilBerkas, Area, Btn, Catatan, Hasil, IkonBtn, Kolom, Kosong, Lembar, Pilih, Teks, useKerja } from '../ui/kit'
import { Galeri } from '../ui/foto'
import { LembarKamera } from '../ui/lembar-kamera'
import { PapanTtd } from './tanda-tangan'
import { sisipkan, uid, useStored } from '../lib/store'
import { BAWAAN, dariTeks, keTeks, nilai, type Butir, type Isi, type Jwb, type Lembar as L, type Pola } from '../lib/ceklis'
import { kepala, kisiFoto, kolomTtd, nomori, tabelIsian } from '../lib/laporan'
import { Penulis, catatanHilang, jadiPdf } from '../lib/pdf'
import { posisi } from '../lib/hp'
import { koordinat } from '../lib/geo'
import { jam, tgl, ymd } from '../lib/format'
import { adaTitipan, type Berkas } from '../lib/files'
import { kabar, tanya, terhapus } from '../ui/dialog'

const JWB: Record<Jwb, string> = { ok: 'Baik', tidak: 'Bermasalah', na: 'Tidak berlaku' }, waktu = (t: number) => `${tgl(ymd(new Date(t)))} ${jam(t)}`
export async function pdfCeklis(l: L, maju?: (p: number) => void) {
  const p = await Penulis.buat(false, 46), n = nilai(l)
  kepala(p, l.pola.nama, [['Judul', l.judul], ['Tempat', l.tempat], ['Mulai', waktu(l.mulai)], ['Selesai', l.selesai ? waktu(l.selesai) : 'Belum diselesaikan'], ['Koordinat', l.p ? `${koordinat(l.p)} (±${Math.round(l.p.acc)} m)` : ''], ['Hasil', `${n.ok} baik, ${n.tidak} bermasalah, ${n.na} tidak berlaku${n.kosong ? `, ${n.kosong} belum diisi` : ''}${n.skor !== null ? `. Nilai ${n.skor}%` : ''}`]])
  if (n.temuan.length) { p.teks('Yang bermasalah', { f: p.bold, size: 13, setelah: 4 }); for (const t of n.temuan) p.teks(`• ${t.b.t} (${t.bagian})${t.i.ket ? ': ' + t.i.ket : ''}`, { size: 10.5 }); p.y -= 12 }
  const foto: { k: string; ket: string }[] = []
  for (const g of l.pola.bagian) {
    p.butuh(60); p.teks(g.nama, { f: p.bold, size: 13, setelah: 2 }); p.garis(.8, .3); p.y -= 7
    for (const b of g.butir) { const i = l.isi[b.id] ?? {}, f0 = foto.length; for (const k of i.foto ?? []) foto.push({ k, ket: `Foto ${foto.length + 1}. ${b.t}${i.ket ? ': ' + i.ket : ''}` }); const v = b.tipe === 'cek' ? (i.j ? JWB[i.j] : 'Belum diisi') : i.v ? `${i.v}${b.satuan ? ' ' + b.satuan : ''}` : 'Belum diisi'; tabelIsian(p, [[b.t, [v, i.ket, foto.length > f0 && `Lihat foto ${foto.length - f0 > 1 ? `${f0 + 1} sampai ${foto.length}` : foto.length}`].filter(Boolean).join('. ')]], 250) }
    p.y -= 10
  }
  if (l.ttd.length) await kolomTtd(p, l.ttd)
  if (foto.length) { p.baru(); p.teks('Lampiran foto', { f: p.bold, size: 15, setelah: 8 }); await kisiFoto(p, foto, 2, 230, i => maju?.(i / foto.length)) }
  nomori(p, l.judul || l.pola.nama); p.d.setTitle(`${l.pola.nama} ${l.judul}`.trim()); return jadiPdf(p.d)
}

function Baris({ b, i, set, kamera }: { b: Butir; i: Isi; set: (x: Isi) => void; kamera: () => void }) {
  const [cat, setCat] = useState(!!i.ket)
  return <li className="butir"><div className="baris-ket"><b>{b.t}{b.wajibFoto && !i.foto?.length && i.j !== 'na' && <small className="perlu"> perlu foto</small>}</b></div>
    {b.tipe === 'cek' ? <div className="tiga-jwb" role="radiogroup" aria-label={b.t}>{(['ok', 'tidak', 'na'] as Jwb[]).map(j => <button type="button" key={j} role="radio" aria-checked={i.j === j} className={j} onClick={() => set({ ...i, j: i.j === j ? undefined : j })}>{JWB[j]}</button>)}</div>
      : b.tipe === 'pilih' ? <Pilih berjudul label={b.t} value={i.v ?? ''} on={v => set({ ...i, v })} opsi={b.opsi!.map(x => [x, x] as const)} />
        : b.tipe === 'angka' ? <span className="uang akhir"><input className="isian" inputMode="decimal" aria-label={b.t} value={i.v ?? ''} onChange={e => set({ ...i, v: e.target.value.replace(/[^\d.,-]/g, '') })} /><i>{b.satuan}</i></span> : <Area rows={1} aria-label={b.t} value={i.v ?? ''} on={v => set({ ...i, v })} />}
    {(cat || i.j === 'tidak') && <Teks aria-label={`Catatan untuk ${b.t}`} placeholder={i.j === 'tidak' ? 'Apa masalahnya?' : 'Catatan'} value={i.ket ?? ''} on={ket => set({ ...i, ket })} />}
    {!!i.foto?.length && <Galeri ks={i.foto} hapus={k => set({ ...i, foto: i.foto!.filter(x => x !== k) })} />}
    <div className="aksi kiri"><Btn kecil jenis="polos" ikon={Camera} onClick={kamera}>Foto</Btn>{b.tipe !== 'teks' && !cat && i.j !== 'tidak' && <Btn kecil jenis="polos" ikon={NotePencil} onClick={() => setCat(true)}>Catatan</Btn>}</div></li>
}

function Isian({ l, set, tutup }: { l: L; set: (f: (o: L) => L) => void; tutup: () => void }) {
  const [foto, setFoto] = useState<Butir | null>(null), [ttd, setTtd] = useState<number | null>(null), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), n = nilai(l), semua = l.pola.bagian.reduce((a, g) => a + g.butir.length, 0)
  const ubah = (id: string, i: Isi) => { set(o => ({ ...o, selesai: undefined, isi: { ...o.isi, [id]: i } })); setJadi([]) }, tandai = (i: number, x: Partial<L['ttd'][number]>) => { set(o => ({ ...o, ttd: o.ttd.map((t, j) => (j === i ? { ...t, ...x } : t)) })); setJadi([]) }
  const pdf = async () => {
    const kurang = [n.kosong && `${n.kosong} butir belum diisi`, n.kurangFoto && `${n.kurangFoto} butir belum ada fotonya`, l.ttd.some(t => !t.ttd) && 'tanda tangan belum lengkap'].filter(Boolean)
    if (kurang.length && !(await tanya({ judul: 'Buat laporannya sekarang?', isi: `Masih ada yang kurang: ${kurang.join(', ')}.`, ya: 'Buat PDF', tidak: 'Lengkapi dulu' }))) return
    k.jalan('Menyusun PDF', async maju => { const x = { ...l, selesai: l.selesai ?? Date.now() }; set(o => ({ ...o, selesai: x.selesai })); setJadi([{ name: `${l.pola.nama} ${l.judul || ymd(new Date(l.mulai))}.pdf`, blob: await pdfCeklis(x, maju) }]); if (catatanHilang()) kabar(catatanHilang(), true) })
  }
  return <><div className="kotak"><h2>{l.pola.nama}</h2><Kolom label="Judul"><Teks value={l.judul} on={judul => set(o => ({ ...o, judul }))} placeholder="Kamar 12, masuk Januari" /></Kolom><Kolom label="Tempat"><Teks value={l.tempat} on={tempat => set(o => ({ ...o, tempat }))} placeholder="Jl. Kenanga 8, Depok" /></Kolom>
      {l.p ? <p className="redup kecil-teks">Lokasi tercatat: {koordinat(l.p)} (±{Math.round(l.p.acc)} m)</p> : <Btn kecil onClick={() => k.jalan('Mencari lokasi', async () => { const p = await posisi(); set(o => ({ ...o, p: { lat: p.lat, lon: p.lon, acc: p.acc } })) })}>Catat lokasi GPS</Btn>}
      <div className="batang"><i style={{ width: `${((semua - n.kosong) / semua) * 100}%` }} /></div><p className="redup">{semua - n.kosong} dari {semua} terisi{n.tidak > 0 && `, ${n.tidak} bermasalah`}{n.skor !== null && `. Nilai ${n.skor}%`}</p></div>
    {l.pola.bagian.map(g => <div className="kotak" key={g.id}><h2>{g.nama}</h2>{g.butir.some(b => b.tipe === 'cek' && !l.isi[b.id]?.j) && <Btn kecil onClick={() => { set(o => ({ ...o, isi: { ...o.isi, ...Object.fromEntries(g.butir.filter(b => b.tipe === 'cek' && !o.isi[b.id]?.j).map(b => [b.id, { ...o.isi[b.id], j: 'ok' as const }])) } })); setJadi([]) }}>Sisanya baik semua</Btn>}<ul>{g.butir.map(b => <Baris key={b.id} b={b} i={l.isi[b.id] ?? {}} set={i => ubah(b.id, i)} kamera={() => setFoto(b)} />)}</ul></div>)}
    {l.ttd.length > 0 && <div className="kotak"><h2>Tanda tangan</h2>{l.ttd.map((t, i) => <div key={i} style={{ display: 'grid', gap: 8 }}><Kolom label={t.peran}><Teks value={t.nama} on={nama => tandai(i, { nama })} placeholder="Nama lengkap" /></Kolom>{t.ttd && <img src={t.ttd} alt={`Tanda tangan ${t.peran}`} style={{ height: 64, background: '#fff', borderRadius: 8, padding: 6 }} />}<Btn kecil ikon={Signature} onClick={() => setTtd(i)}>{t.ttd ? 'Ulangi' : 'Tanda tangan'}</Btn></div>)}</div>}
    {k.bar ?? <div className="aksi"><Btn onClick={tutup}>Kembali ke daftar</Btn><Btn jenis="utama" ikon={FilePdf} onClick={pdf}>Buat PDF</Btn></div>}<Hasil files={jadi} dari="ceklis" />
    <LembarKamera buka={!!foto} tutup={() => setFoto(null)} judul={foto?.t} cap={[l.judul || l.pola.nama, foto?.t ?? '', l.tempat]} on={id => foto && set(o => ({ ...o, isi: { ...o.isi, [foto.id]: { ...o.isi[foto.id], foto: [...(o.isi[foto.id]?.foto ?? []), id] } } }))} />
    <Lembar buka={ttd !== null} tutup={() => setTtd(null)} judul={ttd !== null ? `Tanda tangan ${l.ttd[ttd].peran}` : ''}><PapanTtd on={png => { tandai(ttd!, { ttd: png }); setTtd(null) }} /></Lembar></>
}

export default function Ceklis() {
  const [ls, setLs] = useStored<L[]>('ceklis', []), [polaku, setPolaku] = useStored<Pola[]>('ceklis-pola', []), [buka, setBuka] = useStored<string | null>('ceklis-buka', null), [ed, setEd] = useState<{ id: string; nama: string; teks: string; ttd: string } | null>(null), [bagi, setBagi] = useState<Berkas[]>([])
  useEffect(() => { if (adaTitipan()) setBuka(null) }, []) // eslint-disable-line
  const l = ls.find(x => x.id === buka); if (l) return <Isian l={l} set={f => setLs(o => o.map(x => (x.id === l.id ? f(x) : x)))} tutup={() => { setBuka(null); scrollTo(0, 0) }} />
  const mulai = (p: Pola) => { const id = uid(); setLs(o => [...o, { id, pola: p, judul: '', tempat: '', mulai: Date.now(), isi: {}, ttd: p.ttd.map(peran => ({ peran, nama: '' })) }]); setBuka(id); scrollTo(0, 0) }
  const sunting = (p?: Pola) => setEd(p ? { id: p.bawaan ? '' : p.id, nama: p.bawaan ? p.nama + ' (punyaku)' : p.nama, teks: keTeks(p.bagian), ttd: p.ttd.join(', ') } : { id: '', nama: '', teks: '', ttd: 'Pemeriksa' })
  const simpan = () => { if (!ed) return; const bagian = dariTeks(ed.teks, uid); if (!bagian.length) return kabar('Isi dulu minimal satu butir.', true); const p: Pola = { id: ed.id || uid(), nama: ed.nama.trim(), bagian, ttd: ed.ttd.split(',').map(x => x.trim()).filter(Boolean).slice(0, 4) }; setPolaku(o => (ed.id ? o.map(x => (x.id === ed.id ? p : x)) : [...o, p])); setEd(null) }
  const terima = async (f: File) => { try { const p = JSON.parse(await f.text()); if (p.laciCeklis !== 1 || !Array.isArray(p.bagian)) throw 0; const bagian = dariTeks(keTeks(p.bagian), uid); if (!bagian.length) throw 0; setPolaku(o => [...o, { id: uid(), nama: String(p.nama).slice(0, 80), ttd: (p.ttd as unknown[]).map(String).slice(0, 4), bagian }]); kabar('Ceklis ditambahkan') } catch { kabar('Ini bukan berkas ceklis dari Laci.', true) } }
  return <>{ls.length > 0 && <div className="kotak"><h2>Yang sudah dibuat</h2><ul className="daftar">{[...ls].reverse().map(x => { const n = nilai(x); return <li key={x.id}><button type="button" className="utama-b" onClick={() => { setBuka(x.id); scrollTo(0, 0) }}><b>{x.judul || x.pola.nama}</b><small>{waktu(x.mulai)}, {n.kosong ? `${n.kosong} belum diisi` : n.tidak ? `${n.tidak} bermasalah` : 'semua baik'}</small></button><IkonBtn ikon={Copy} label={`Periksa ulang ${x.judul || x.pola.nama}`} onClick={() => { const id = uid(); setLs(o => [...o, { ...x, id, mulai: Date.now(), selesai: undefined, isi: {}, p: undefined, ttd: x.ttd.map(t => ({ ...t, ttd: undefined })) }]); setBuka(id); scrollTo(0, 0); kabar('Salinan kosong dengan judul dan tempat yang sama') }} /><IkonBtn ikon={Trash} label={`Hapus ${x.judul || x.pola.nama}`} onClick={() => { const i = ls.indexOf(x); setLs(o => o.filter(y => y.id !== x.id)); terhapus('Ceklis dihapus', () => setLs(o => sisipkan(o, x, i))) }} /></li> })}</ul></div>}
    <div className="kotak"><h2>Mulai ceklis baru</h2><ul className="daftar">{[...polaku, ...BAWAAN].map(p => <li key={p.id}><button type="button" className="utama-b" onClick={() => mulai(p)}><b>{p.nama}</b><small>{p.bagian.reduce((a, g) => a + g.butir.length, 0)} butir</small></button><IkonBtn ikon={PencilSimple} label={p.bawaan ? `Salin dan ubah ${p.nama}` : `Ubah ${p.nama}`} onClick={() => sunting(p)} /></li>)}</ul><div className="aksi"><Btn ikon={Plus} onClick={() => sunting()}>Buat sendiri</Btn></div><AmbilBerkas titipan ringkas terima={['lain']} label="Terima ceklis dari teman" on={([f]) => terima(f)} /></div>
    {!ls.length && <Kosong ikon={CheckSquareOffset} judul="Periksa, foto, tanda tangan, kirim">Setiap ceklis jadi PDF berisi hasil, foto bukti, dan tanda tangan kedua pihak.</Kosong>}<Hasil files={bagi} dari="ceklis" />
    <Lembar buka={!!ed} tutup={() => setEd(null)} judul={ed?.id ? 'Ubah ceklis' : 'Ceklis baru'}>{ed && <><Kolom label="Nama"><Teks value={ed.nama} on={nama => setEd({ ...ed, nama })} placeholder="Cek genset mingguan" /></Kolom><Kolom label="Isi ceklis" hint="Satu butir per baris. Awali judul bagian dengan #."><Area rows={11} value={ed.teks} on={teks => setEd({ ...ed, teks })} placeholder={'# Mesin\nOli cukup\nTidak ada kebocoran [foto]\nJam operasi [angka: jam]\nCatatan [teks]'} /></Kolom><Catatan>Tambahan di akhir baris: [foto] wajib difoto, [angka: satuan], [teks], atau pilihan seperti [Masuk/Keluar].</Catatan><Kolom label="Yang tanda tangan" hint="Pisahkan dengan koma. Kosongkan kalau tidak perlu."><Teks value={ed.ttd} on={ttd => setEd({ ...ed, ttd })} /></Kolom>
      <div className="aksi">{ed.id && <Btn onClick={() => { const i = polaku.findIndex(x => x.id === ed.id), x = polaku[i]; setPolaku(o => o.filter(y => y.id !== ed.id)); setEd(null); terhapus('Pola dihapus', () => setPolaku(o => sisipkan(o, x, i))) }}>Hapus</Btn>}{ed.id && <Btn onClick={() => { const p = polaku.find(x => x.id === ed.id)!; setBagi([{ name: `${p.nama}.laci-ceklis`, blob: new Blob([JSON.stringify({ laciCeklis: 1, nama: p.nama, ttd: p.ttd, bagian: p.bagian })], { type: 'application/json' }) }]); setEd(null) }}>Kirim ke teman</Btn>}<Btn jenis="utama" disabled={!ed.nama.trim() || !ed.teks.trim()} onClick={simpan}>Simpan</Btn></div></>}</Lembar></>
}
