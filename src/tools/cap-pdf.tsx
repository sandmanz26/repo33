import { useEffect, useState } from 'react'
import { AmbilBerkas, Btn, Geser, Hasil, Kanvas, Kolom, Langkah, Pilih, Saklar, Teks, useKerja } from '../ui/kit'
import { bersihTeks, bukaPdf, gambarHalaman, jadiPdf, muatPdf, StandardFonts, rgb, type Terbuka } from '../lib/pdf'
import { namaDasar, type Berkas } from '../lib/files'

export default function CapPdf() {
  const [t, setT] = useState<Terbuka | null>(null), [cap, setCap] = useState(true), [teks, setTeks] = useState('RAHASIA'), [gaya, setGaya] = useState<'satu' | 'penuh'>('satu'), [op, setOp] = useState(18)
  const [no, setNo] = useState(false), [pola, setPola] = useState('{n}'), [letak, setLetak] = useState<'tengah' | 'kanan'>('tengah'), [mulai, setMulai] = useState(1), [lewat, setLewat] = useState(0), [lihat, setLihat] = useState<HTMLCanvasElement | null>(null), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const buat = async (hanya?: number) => {
    const d = await muatPdf(t!), f = await d.embedFont(StandardFonts.HelveticaBold), fr = await d.embedFont(StandardFonts.Helvetica), ps = d.getPages()
    ps.forEach((p, i) => {
      if (hanya !== undefined && i !== hanya) return
      const rot = ((p.getRotation().angle % 360) + 360) % 360, { x: ox, y: oy, width: W, height: H } = p.getCropBox(), lw = rot % 180 ? H : W, lh = rot % 180 ? W : H
      const T = (X: number, Y: number) => (rot === 90 ? { x: ox + W - Y, y: oy + X } : rot === 180 ? { x: ox + W - X, y: oy + H - Y } : rot === 270 ? { x: ox + Y, y: oy + H - X } : { x: ox + X, y: oy + Y })
      const tulis = (s: string, X: number, Y: number, size: number, font: typeof f, sudut: number, opacity: number, abu: number) => p.drawText(s, { ...T(X, Y), size, font, opacity, color: rgb(abu, abu, abu), rotate: { type: 'degrees', angle: rot + sudut } as never })
      const s = bersihTeks(teks.trim(), f)
      if (cap && s) {
        const a = Math.PI / 4
        if (gaya === 'satu') { const sz = Math.min(130, (Math.hypot(lw, lh) * .62) / f.widthOfTextAtSize(s, 1)), w = f.widthOfTextAtSize(s, sz); tulis(s, lw / 2 - (w / 2) * Math.cos(a) + sz * .35 * Math.sin(a), lh / 2 - (w / 2) * Math.sin(a) - sz * .35 * Math.cos(a), sz, f, 45, op / 100, .25) }
        else { const sz = 20, w = f.widthOfTextAtSize(s, sz) + 50; for (let y = -lw, r = 0; y < lh + lw; y += 92, r++) for (let x = -w + (r % 2) * (w / 2); x < lw + w; x += w * .95) if (y > -w && y < lh + 40) tulis(s, x, y, sz, f, 45, op / 100, .25) }
      }
      if (no && i >= lewat) { const s = bersihTeks(pola.replaceAll('{n}', String(i - lewat + mulai)).replaceAll('{total}', String(ps.length - lewat + mulai - 1)), fr), w = fr.widthOfTextAtSize(s, 10.5); tulis(s, letak === 'tengah' ? (lw - w) / 2 : lw - w - 42, 28, 10.5, fr, 0, 1, .15) }
    })
    return jadiPdf(d)
  }
  useEffect(() => { if (!t) return; let ok = true; const id = setTimeout(async () => { const h = Math.min(no ? lewat : 0, t.view.numPages - 1), b = await buat(h), v = await bukaPdf(b), c = await gambarHalaman(v.view, h + 1, 700); if (ok) setLihat(c) }, 250); setJadi([]); return () => { ok = false; clearTimeout(id) } }, [t, cap, teks, gaya, op, no, pola, letak, mulai, lewat]) // eslint-disable-line
  if (!t) return k.bar ?? <AmbilBerkas terima={['pdf']} on={([f]) => k.jalan('Membuka PDF', async () => setT(await bukaPdf(f)))} />
  return <>
    {lihat && <div className="panggung" style={{ touchAction: 'auto' }}><Kanvas c={lihat} /></div>}
    <div className="kotak"><Saklar label="Tanda air" value={cap} on={setCap} />{cap && <><Kolom label="Tulisan"><Teks value={teks} on={setTeks} maxLength={80} /></Kolom><Pilih label="Gaya" value={gaya} on={setGaya} opsi={[['satu', 'Satu besar'], ['penuh', 'Memenuhi halaman']]} /><Geser label="Kepekatan" value={op} on={setOp} min={5} max={60} tampil={op + '%'} /></>}</div>
    <div className="kotak"><Saklar label="Nomor halaman" value={no} on={setNo} />{no && <><Pilih label="Format nomor" value={pola} on={setPola} opsi={[['{n}', '1'], ['{n} / {total}', '1 / 9'], ['Halaman {n}', 'Halaman 1'], ['- {n} -', '- 1 -']]} /><Pilih label="Letak" value={letak} on={setLetak} opsi={[['tengah', 'Tengah bawah'], ['kanan', 'Kanan bawah']]} />
      <Kolom baris label="Mulai dari angka"><Langkah label="angka awal" value={mulai} on={setMulai} min={1} /></Kolom><Kolom baris label="Lewati halaman depan" hint="Untuk sampul"><Langkah label="halaman yang dilewati" value={lewat} on={setLewat} max={t.view.numPages - 1} /></Kolom></>}</div>
    {k.bar ?? <Btn jenis="utama" penuh disabled={!no && !(cap && teks.trim())} onClick={() => k.jalan('Mencap semua halaman', async () => setJadi([{ name: namaDasar(t.name) + '-cap.pdf', blob: await buat() }]))}>Terapkan ke {t.view.numPages} halaman</Btn>}
    <Hasil files={jadi} dari="cap-pdf" />
  </>
}
