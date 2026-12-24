import { useEffect, useState } from 'react'
import { AmbilBerkas, Btn, Geser, Hasil, Kanvas, Kolom, Langkah, Pilih, Saklar, Teks, useKerja } from '../ui/kit'
import { SANDI_SAMA, tutupPdf, bersihTeks, bukaPdf, gambarHalaman, jadiPdf, muatPdf, StandardFonts, rgb, type Terbuka } from '../lib/pdf'
import { namaDasar, type Berkas } from '../lib/files'

type Letak = 'bk' | 'bt' | 'bn' | 'ak' | 'at' | 'an'
export const romawi = (n: number) => { let s = ''; for (const [v, r] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as const) while (n >= v) { s += r; n -= v } return s }
/** Membagi kalimat menjadi n baris yang panjangnya kira-kira sama. */
function bagiBaris(s: string, n: number) { const o: string[] = [''], L = s.length / n; for (const w of s.split(' ')) { if (o.at(-1) && o.length < n && (o.at(-1) + ' ' + w).length > L * 1.15) o.push(w); else o[o.length - 1] = (o.at(-1) + ' ' + w).trim() } return o }
export default function CapPdf() {
  const [ukNo, setUkNo] = useState(10.5), [sampai, setSampai] = useState(0), [ukCap, setUkCap] = useState(100)
  const [t, setT] = useState<Terbuka | null>(null), [cap, setCap] = useState(true), [teks, setTeks] = useState('RAHASIA'), [gaya, setGaya] = useState<'satu' | 'penuh'>('satu'), [op, setOp] = useState(18)
  const [no, setNo] = useState(false), [pola, setPola] = useState('{n}'), [letak, setLetak] = useState<Letak>('bt'), [mulai, setMulai] = useState(1), [lewat, setLewat] = useState(0), [lihat, setLihat] = useState<HTMLCanvasElement | null>(null), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const buat = async (hanya?: number) => {
    const d = await muatPdf(t!), f = await d.embedFont(StandardFonts.HelveticaBold), fr = await d.embedFont(StandardFonts.Helvetica), ps = d.getPages(), akhir = sampai && sampai > lewat ? Math.min(sampai, ps.length) : ps.length
    ps.forEach((p, i) => {
      if (hanya !== undefined && i !== hanya) return
      const rot = ((p.getRotation().angle % 360) + 360) % 360, { x: ox, y: oy, width: W, height: H } = p.getCropBox(), lw = rot % 180 ? H : W, lh = rot % 180 ? W : H
      const T = (X: number, Y: number) => (rot === 90 ? { x: ox + W - Y, y: oy + X } : rot === 180 ? { x: ox + W - X, y: oy + H - Y } : rot === 270 ? { x: ox + Y, y: oy + H - X } : { x: ox + X, y: oy + Y })
      const tulis = (s: string, X: number, Y: number, size: number, font: typeof f, sudut: number, opacity: number, abu: number) => p.drawText(s, { ...T(X, Y), size, font, opacity, color: rgb(abu, abu, abu), rotate: { type: 'degrees', angle: rot + sudut } as never })
      const s = bersihTeks(teks.trim(), f)
      if (cap && s) {
        const a = Math.PI / 4
        if (gaya === 'satu') {
          // Tulisan panjang dibagi beberapa baris supaya tetap besar, bukan menyusut jadi garis tipis.
          const baris = s.length < 16 ? [s] : bagiBaris(s, Math.min(4, Math.ceil(s.length / 18))), sz = Math.min(130, (Math.hypot(lw, lh) * .62) / Math.max(...baris.map(b => f.widthOfTextAtSize(b, 1)))) * ukCap / 100
          baris.forEach((b, r) => { const w = f.widthOfTextAtSize(b, sz), turun = (r - (baris.length - 1) / 2) * sz * 1.12 + sz * .35; tulis(b, lw / 2 - (w / 2) * Math.cos(a) + turun * Math.sin(a), lh / 2 - (w / 2) * Math.sin(a) - turun * Math.cos(a), sz, f, 45, op / 100, .25) })
        }
        else { const sz = (20 * ukCap) / 100, w = f.widthOfTextAtSize(s, sz) + 50; for (let y = -lw, r = 0; y < lh + lw; y += sz * 4.6, r++) for (let x = -w + (r % 2) * (w / 2); x < lw + w; x += w * .95) if (y > -w && y < lh + 40) tulis(s, x, y, sz, f, 45, op / 100, .25) }
      }
      if (no && i >= lewat && i < akhir) { const angka = i - lewat + mulai, s = bersihTeks(pola.replaceAll('{n}', String(angka)).replaceAll('{i}', romawi(angka)).replaceAll('{total}', String(akhir - lewat + mulai - 1)), fr), w = fr.widthOfTextAtSize(s, ukNo); tulis(s, letak[1] === 't' ? (lw - w) / 2 : letak[1] === 'k' ? 42 : lw - w - 42, letak[0] === 'b' ? 28 : lh - 28 - ukNo * .7, ukNo, fr, 0, 1, .15) }
    })
    return jadiPdf(d, hanya === undefined ? t! : undefined)
  }
  useEffect(() => { if (!t) return; let ok = true; const id = setTimeout(async () => { const h = Math.min(no ? lewat : 0, t.view.numPages - 1), b = await buat(h), v = await bukaPdf(b), c = await gambarHalaman(v.view, h + 1, 700); tutupPdf(v); if (ok) setLihat(c) }, 250); setJadi([]); return () => { ok = false; clearTimeout(id) } }, [t, cap, teks, gaya, op, no, pola, letak, mulai, lewat, sampai, ukNo, ukCap]) // eslint-disable-line
  if (!t) return k.bar ?? <AmbilBerkas terima={['pdf']} on={([f]) => k.jalan('Membuka PDF', async () => setT(await bukaPdf(f)))} />
  return <>
    {lihat && <div className="panggung" style={{ touchAction: 'auto' }}><Kanvas c={lihat} /></div>}
    <div className="kotak"><Saklar label="Tanda air" value={cap} on={setCap} />{cap && <><Kolom label="Tulisan"><Teks value={teks} on={setTeks} maxLength={80} /></Kolom><Pilih label="Gaya" value={gaya} on={setGaya} opsi={[['satu', 'Satu besar'], ['penuh', 'Memenuhi halaman']]} /><Geser label="Kepekatan" value={op} on={setOp} min={5} max={60} tampil={op + '%'} /><Geser label="Ukuran tulisan" value={ukCap} on={setUkCap} min={40} max={150} step={5} tampil={ukCap + '%'} /></>}</div>
    <div className="kotak"><Saklar label="Nomor halaman" value={no} on={setNo} />{no && <><Pilih label="Format nomor" value={pola} on={setPola} opsi={[['{n}', '1'], ['{n} / {total}', '1 / 9'], ['Halaman {n}', 'Halaman 1'], ['- {n} -', '- 1 -'], ['{i}', 'i, ii, iii']]} /><Pilih label="Letak" value={letak} on={setLetak} opsi={[['bk', 'Kiri bawah'], ['bt', 'Tengah bawah'], ['bn', 'Kanan bawah'], ['ak', 'Kiri atas'], ['at', 'Tengah atas'], ['an', 'Kanan atas']]} />
      <Kolom baris label="Mulai dari angka"><Langkah label="angka awal" value={mulai} on={setMulai} min={1} /></Kolom><Kolom baris label="Lewati halaman depan" hint="Untuk sampul"><Langkah label="halaman yang dilewati" value={lewat} on={setLewat} max={t.view.numPages - 1} /></Kolom><Kolom baris label="Berhenti di halaman" hint="Untuk skripsi: beri romawi dulu di bagian depan, simpan, lalu nomori sisanya."><Langkah label="halaman terakhir" value={sampai || t.view.numPages} on={v => setSampai(v >= t.view.numPages ? 0 : v)} min={lewat + 1} max={t.view.numPages} /></Kolom><Kolom baris label="Ukuran angka"><Langkah label="ukuran angka" value={ukNo} on={setUkNo} min={8} max={16} step={.5} akhiran=" pt" /></Kolom></>}</div>
    {k.bar ?? <Btn jenis="utama" penuh disabled={!no && !(cap && teks.trim())} onClick={() => k.jalan('Mencap semua halaman', async () => setJadi([{ name: namaDasar(t.name) + '-cap.pdf', blob: await buat() }]))}>Terapkan ke {t.view.numPages} halaman</Btn>}
    <Hasil files={jadi} dari="cap-pdf" info={t.sandi && SANDI_SAMA} />
  </>
}
