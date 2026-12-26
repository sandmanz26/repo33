import { useEffect, useRef, useState } from 'react'
import { AmbilBerkas, Btn, Geser, Hasil, Pilih, useKerja } from '../ui/kit'
import { ctx2d, jadiBerkas, kanvas, muatGambar, ubahUkuran } from '../lib/image'
import type { Berkas } from '../lib/files'

type Latar = 'buram' | '#ffffff' | '#111111'
function susun(c: HTMLCanvasElement, f: HTMLCanvasElement, r: number, l: Latar, tepi: number, sisi: number) {
  const W = r >= 1 ? sisi : Math.round(sisi * r), H = r >= 1 ? Math.round(sisi / r) : sisi, x = (c.width = W, c.height = H, ctx2d(c))
  // Mengecilkan lalu membesarkan lagi menghasilkan buram yang sama di semua browser, termasuk yang tidak punya filter kanvas.
  if (l === 'buram') { const s = Math.max(W / f.width, H / f.height), k = ubahUkuran(f, Math.max(8, f.width * s * .03), Math.max(8, f.height * s * .03)), q = Math.max(W / k.width, H / k.height) * 1.12; x.imageSmoothingQuality = 'high'; const m = kanvas(W / 6, H / 6), y = ctx2d(m); y.imageSmoothingQuality = 'high'; y.drawImage(k, (m.width - (k.width * q) / 6) / 2, (m.height - (k.height * q) / 6) / 2, (k.width * q) / 6, (k.height * q) / 6); x.drawImage(m, 0, 0, W, H); x.fillStyle = 'rgb(0 0 0 / .16)'; x.fillRect(0, 0, W, H) } else { x.fillStyle = l; x.fillRect(0, 0, W, H) }
  const t = (tepi / 100) * Math.min(W, H), s = Math.min((W - 2 * t) / f.width, (H - 2 * t) / f.height); x.imageSmoothingQuality = 'high'; x.drawImage(f, (W - f.width * s) / 2, (H - f.height * s) / 2, f.width * s, f.height * s)
}
export default function FotoUtuh() {
  const [fs, setFs] = useState<File[]>([]), [c, setC] = useState<HTMLCanvasElement | null>(null), [r, setR] = useState(1), [l, setL] = useState<Latar>('buram'), [tepi, setTepi] = useState(0), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (c && ref.current) susun(ref.current, c, r, l, tepi, 900); setJadi([]) }, [c, r, l, tepi])
  if (!c) return k.bar ?? <AmbilBerkas terima={['gambar']} banyak on={x => k.jalan('Membuka foto', async () => { setC(await muatGambar(x[0], 1400)); setFs(x) })} label="Pilih foto" />
  return <><div className="panggung"><canvas ref={ref} aria-label="Pratinjau" /></div>{fs.length > 1 && <p className="redup">Contoh dari foto pertama. {fs.length} foto dikerjakan sekaligus.</p>}
    <div className="kotak"><Pilih label="Untuk" value={r} on={setR} opsi={[[1, 'Persegi'], [.8, 'Feed 4:5'], [9 / 16, 'Story'], [16 / 9, 'Lebar']]} /><Pilih label="Pinggirnya" value={l} on={setL} opsi={[['buram', 'Buram'], ['#ffffff', 'Putih'], ['#111111', 'Hitam']]} /><Geser label="Jarak dari tepi" value={tepi} on={setTepi} min={0} max={15} tampil={`${tepi}%`} /></div>
    {k.bar ?? <div className="aksi"><Btn onClick={() => setC(null)}>Foto lain</Btn><Btn jenis="utama" onClick={() => k.jalan('Mengerjakan', async maju => { const o: Berkas[] = []; for (const [i, f] of fs.entries()) { const m = kanvas(1, 1), g = await muatGambar(f, 3000); susun(m, g, r, l, tepi, r === 1 ? 2048 : 1920); o.push(await jadiBerkas(m, f.name, '-utuh')); maju((i + 1) / fs.length) } setJadi(o) })}>{fs.length > 1 ? `Kerjakan ${fs.length} foto` : 'Jadikan'}</Btn></div>}<Hasil files={jadi} dari="foto-utuh" /></>
}
