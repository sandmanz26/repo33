import { useEffect, useRef, useState } from 'react'
import { Camera, FilePdf, GearSix, Images, Plus } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, Hasil, Kolom, Kosong, Lembar, Pilih, Saklar, Teks, useKerja } from '../ui/kit'
import { Kamera, type KameraRef } from '../ui/kamera'
import { Galeri } from '../ui/foto'
import { uid, useStored, sisipkan } from '../lib/store'
import { ambilMedia, simpanMedia, wajibMedia } from '../lib/media'
import { capFoto, lokasiCap, waktuCap } from '../lib/cap'
import { kepala, kisiFoto, nomori, sha256 } from '../lib/laporan'
import { Penulis, catatanHilang, jadiPdf } from '../lib/pdf'
import { keBlob, muatGambar, ubahUkuran } from '../lib/image'
import { useLokasi } from '../lib/hp'
import { getar } from '../lib/notif'
import { kmlTitik, koordinat, tautanPeta, type LL } from '../lib/geo'
import { berkasCsv, jam, tgl, ymd } from '../lib/format'
import { zip, type Berkas } from '../lib/files'
import { kabar, mintaTeks, terhapus } from '../ui/dialog'

export interface Bukti { id: string; k: string; asli?: string; t: number; p?: LL & { acc: number }; proyek: string; ket: string; tahap: Tahap; hash: string }
type Tahap = '' | 'Sebelum' | 'Proses' | 'Sesudah'
interface Opsi { oleh: string; tempat: string; asli: boolean; lokasi: boolean; logo?: string }
const AWAL = 'Umum'
/** Pasangan sebelum–sesudah: foto ke-n "Sebelum" bersanding dengan foto ke-n "Sesudah" untuk keterangan yang sama. */
export function pasangan(fs: Bukti[]): [Bukti, Bukti][] {
  const g = new Map<string, { a: Bukti[]; b: Bukti[] }>(); for (const f of [...fs].sort((a, b) => a.t - b.t)) { if (f.tahap !== 'Sebelum' && f.tahap !== 'Sesudah') continue; const k = f.ket.trim().toLowerCase(); if (!g.has(k)) g.set(k, { a: [], b: [] }); g.get(k)![f.tahap === 'Sebelum' ? 'a' : 'b'].push(f) }
  return [...g.values()].flatMap(({ a, b }) => a.slice(0, b.length).map((x, i) => [x, b[i]] as [Bukti, Bukti]))
}
export default function KameraBukti() {
  const [semua, setSemua] = useStored<Bukti[]>('bukti', []), [proyek, setProyek] = useStored<string[]>('bukti-proyek', [AWAL]), [kini, setKini] = useStored('bukti-kini', AWAL), [o, setO] = useStored<Opsi>('bukti-opsi', { oleh: '', tempat: '', asli: false, lokasi: true })
  const [ket, setKet] = useState(''), [tahap, setTahap] = useState<Tahap>(''), [kam, setKam] = useState(true), [atur, setAtur] = useState(false), [per, setPer] = useState(4), [jadi, setJadi] = useState<Berkas[]>([]), [logo, setLogo] = useState<HTMLCanvasElement | null>(null), [, tik] = useState(0)
  const cam = useRef<KameraRef>(null), k = useKerja(), { p, salah } = useLokasi(kam && o.lokasi), fs = semua.filter(f => f.proyek === kini).sort((a, b) => b.t - a.t), sekarang = Date.now(), [sibuk, setSibuk] = useState(false)
  useEffect(() => { if (!kam) return; const id = setInterval(() => tik(x => x + 1), 1000); return () => clearInterval(id) }, [kam])
  useEffect(() => { if (!o.logo) return setLogo(null); ambilMedia(o.logo).then(b => b && muatGambar(b, 500).then(setLogo)).catch(() => {}) }, [o.logo])
  const lok = o.lokasi ? lokasiCap(p, sekarang) : '', baris = [[kini !== AWAL && kini, tahap].filter(Boolean).join(', '), ket, o.tempat, lok, o.oleh && `Oleh ${o.oleh}`].filter(Boolean) as string[]
  const jepret = async () => {
    const c = cam.current?.ambil(); if (!c || sibuk) return; setSibuk(true); getar()
    try {
      const t = Date.now(), segar = o.lokasi && p && t - p.t <= 120_000 ? p : null, bl = await keBlob(capFoto(c, t, baris, logo ?? undefined), 'image/jpeg', .86), id = await simpanMedia(bl), asli = o.asli ? await simpanMedia(await keBlob(c, 'image/jpeg', .9)) : undefined, hash = await sha256(bl)
      setSemua(l => [...l, { id: uid(), k: id, asli, t, p: segar ? { lat: segar.lat, lon: segar.lon, acc: segar.acc } : undefined, proyek: kini, ket, tahap, hash }]); setJadi([])
    } catch (e) { kabar((e as Error).message, true) } finally { setSibuk(false) }
  }
  const namaBerkas = (f: Bukti, i: number) => `${ymd(new Date(f.t))}_${jam(f.t).replace('.', '')}_${String(i + 1).padStart(3, '0')}.jpg`, urut = [...fs].reverse(), ketFoto = (f: Bukti) => [[f.tahap, f.ket].filter(Boolean).join(': '), `${tgl(ymd(new Date(f.t)))} ${jam(f.t)}`, f.p && `${koordinat(f.p)} (±${Math.round(f.p.acc)} m)`].filter(Boolean).join('\n')
  const pdf = (pas = false) => k.jalan('Menyusun laporan', async maju => {
    const d = await Penulis.buat(false, 42), ps = pasangan(urut), isi = pas ? ps.flat() : urut
    kepala(d, pas ? 'Foto sebelum dan sesudah' : 'Laporan foto', [['Proyek', kini], ['Jumlah foto', String(isi.length)], ['Rentang waktu', `${tgl(ymd(new Date(isi[0].t)))} ${jam(isi[0].t)} sampai ${tgl(ymd(new Date(isi.at(-1)!.t)))} ${jam(isi.at(-1)!.t)}`], ['Dibuat oleh', o.oleh]])
    await kisiFoto(d, isi.map(f => ({ k: f.k, ket: ketFoto(f) })), per === 1 ? 1 : 2, per === 1 ? 560 : per === 2 || pas ? 300 : per === 4 ? 270 : 165, i => maju(i / isi.length))
    nomori(d, kini); d.d.setTitle(`Laporan foto ${kini}`); setJadi([{ name: `Laporan foto ${kini}.pdf`, blob: await jadiPdf(d.d) }]); if (catatanHilang()) kabar(catatanHilang(), true)
  })
  const bungkus = () => k.jalan('Membungkus', async maju => {
    const b: Berkas[] = []; for (const [i, f] of urut.entries()) { b.push({ name: namaBerkas(f, i), blob: await wajibMedia(f.k) }); if (f.asli) { const a = await ambilMedia(f.asli); if (a) b.push({ name: 'asli_' + namaBerkas(f, i), blob: a }) } maju((i + 1) / urut.length) }
    b.push({ name: 'daftar.csv', blob: berkasCsv([['Berkas', 'Tanggal', 'Jam', 'Tahap', 'Keterangan', 'Lintang', 'Bujur', 'Galat (m)', 'Peta', 'SHA-256'], ...urut.map((f, i) => [namaBerkas(f, i), ymd(new Date(f.t)), jam(f.t), f.tahap, f.ket, f.p ? Number(f.p.lat.toFixed(6)) : '', f.p ? Number(f.p.lon.toFixed(6)) : '', f.p ? Math.round(f.p.acc) : '', f.p ? tautanPeta(f.p) : '', f.hash])]) })
    const g = urut.filter(f => f.p); if (g.length) b.push({ name: 'peta.kml', blob: kmlTitik(kini, g.map(f => ({ ...f.p!, nama: `${tgl(ymd(new Date(f.t)))} ${jam(f.t)}`, ket: f.ket }))) })
    setJadi([{ name: `Foto ${kini}.zip`, blob: await zip(b) }])
  })
  const tambahProyek = async () => { const n = (await mintaTeks({ judul: 'Nama proyek', contoh: 'Renovasi Ruko Blok B', ya: 'Tambah' }))?.trim(); if (!n) return; if (!proyek.includes(n)) setProyek(x => [...x, n]); setKini(n); setJadi([]) }
  const w = waktuCap(sekarang)
  return <>
    <div className="kotak"><div className="baris-ket"><h2>Proyek</h2><Btn kecil ikon={Plus} onClick={tambahProyek}>Baru</Btn></div><Pilih berjudul label="Proyek" value={kini} on={v => { setKini(v); setJadi([]) }} opsi={proyek.map(x => [x, `${x} ${semua.filter(f => f.proyek === x).length || ''}`.trim()] as const)} /></div>
    {kam ? <><Kamera ref={cam} rasio="3 / 4"><div className="cap-langsung"><b>{w.jam}</b><span>{w.hari}{baris.map((b, i) => <span key={i} style={i === 0 && kini !== AWAL ? { fontWeight: 700 } : undefined}>{b}</span>)}</span></div></Kamera>
      <div className="baris-rana"><Btn kecil ikon={GearSix} onClick={() => setAtur(true)}>Isi cap</Btn><button type="button" className="rana" aria-label="Jepret" disabled={sibuk} onClick={jepret} /><Btn kecil ikon={Images} onClick={() => setKam(false)}>{fs.length} foto</Btn></div>
      {salah && o.lokasi && <Catatan awas>{salah}</Catatan>}{o.lokasi && !salah && p && p.acc > 50 && <Catatan>Lokasi masih kasar (±{Math.round(p.acc)} m). Tunggu sebentar di tempat terbuka supaya lebih tepat.</Catatan>}
      <div className="kotak"><Kolom label="Keterangan"><Teks value={ket} on={setKet} placeholder="Pengecoran lantai 2" maxLength={160} /></Kolom><Pilih label="Tahap" value={tahap} on={setTahap} opsi={[['', 'Tidak ada'], ['Sebelum', 'Sebelum'], ['Proses', 'Proses'], ['Sesudah', 'Sesudah']]} /></div></>
      : <Btn jenis="utama" ikon={Camera} penuh onClick={() => setKam(true)}>Buka kamera</Btn>}
    {!kam && (fs.length ? <><div className="kotak"><div className="baris-ket"><h2>{kini}</h2><span className="redup">{fs.length} foto</span></div><Galeri ks={fs.map(f => f.k)} ket={i => { const f = fs[i]; return <><p style={{ whiteSpace: 'pre-line' }}>{ketFoto(f)}</p>{f.p && <a href={tautanPeta(f.p)} target="_blank" rel="noreferrer">Buka di peta</a>}</> }} hapus={x => { const i = semua.findIndex(f => f.k === x), f = semua[i]; setSemua(l => l.filter(y => y.k !== x)); setJadi([]); terhapus('Foto dihapus', () => setSemua(l => sisipkan(l, f, i))) }} /></div>
      <div className="kotak"><h2>Buat laporan</h2><Pilih label="Foto per halaman" value={per} on={setPer} opsi={[[1, '1'], [2, '2'], [4, '4'], [6, '6']]} />{k.bar ?? <><Btn jenis="utama" ikon={FilePdf} onClick={() => pdf()}>Laporan PDF</Btn>{pasangan(fs).length > 0 && <Btn onClick={() => pdf(true)}>PDF sebelum dan sesudah, {pasangan(fs).length} pasang</Btn>}<Btn onClick={bungkus}>Semua foto, CSV, dan peta (ZIP)</Btn></>}</div><Hasil files={jadi} dari="bukti" />
      <Catatan>Di dalam ZIP ada kode SHA-256 tiap foto. Kirim daftarnya ke atasan atau klien hari itu juga: kalau fotonya diubah belakangan, kodenya tidak akan cocok lagi.</Catatan></>
      : <Kosong ikon={Images} judul="Belum ada foto di proyek ini">Foto yang kamu ambil tersimpan di sini, terpisah dari galeri HP.</Kosong>)}
    <Lembar buka={atur} tutup={() => setAtur(false)} judul="Isi cap"><Kolom label="Nama kamu atau perusahaan"><Teks value={o.oleh} on={oleh => setO({ ...o, oleh })} placeholder="CV Karya Mandiri" maxLength={80} /></Kolom><Kolom label="Nama tempat" hint="Ditulis sendiri. Mengubah koordinat jadi alamat jalan butuh server."><Teks value={o.tempat} on={tempat => setO({ ...o, tempat })} placeholder="Jl. Melati 5, Sleman" maxLength={120} /></Kolom>
      <Saklar label="Cap koordinat GPS" value={o.lokasi} on={lokasi => setO({ ...o, lokasi })} /><Saklar label="Simpan juga foto tanpa cap" hint="Memakai penyimpanan dua kali lipat." value={o.asli} on={asli => setO({ ...o, asli })} />
      <div className="kolom"><span className="lbl">Logo</span><AmbilBerkas ringkas terima={['gambar']} label={o.logo ? 'Ganti logo' : 'Pilih logo'} on={async ([f]) => { try { const c = await muatGambar(f, 500), s = Math.min(1, 400 / Math.max(c.width, c.height)); setO({ ...o, logo: await simpanMedia(await keBlob(ubahUkuran(c, c.width * s, c.height * s), 'image/png')) }) } catch (e) { kabar((e as Error).message, true) } }} />{o.logo && <Btn kecil onClick={() => setO({ ...o, logo: undefined })}>Hapus logo</Btn>}</div><Btn jenis="utama" onClick={() => setAtur(false)}>Selesai</Btn></Lembar>
  </>
}
