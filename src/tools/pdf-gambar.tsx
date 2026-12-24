import { useState } from 'react'
import { AmbilBerkas, Btn, Hasil, Kolom, Pilih, Teks, useKerja } from '../ui/kit'
import { bukaPdf, gambarHalaman, type Terbuka } from '../lib/pdf'
import { jadiBerkas } from '../lib/image'
import type { Berkas } from '../lib/files'
import { rentang } from './atur'

export default function PdfGambar() {
  const [t, setT] = useState<Terbuka | null>(null), [f, setF] = useState<'image/jpeg' | 'image/png'>('image/jpeg'), [dpi, setDpi] = useState(150), [r, setR] = useState(''), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  if (!t) return k.bar ?? <AmbilBerkas terima={['pdf']} on={([f]) => k.jalan('Membuka PDF', async () => setT(await bukaPdf(f)))} />
  return <>
    <div className="kotak"><h2>{t.name}</h2><Kolom label="Halaman" hint={`Kosongkan untuk semua (${t.view.numPages} halaman).`}><Teks value={r} on={setR} placeholder="1-3, 7" /></Kolom>
      <Pilih label="Format" value={f} on={setF} opsi={[['image/jpeg', 'JPG'], ['image/png', 'PNG']]} /><Pilih label="Ketajaman" value={dpi} on={setDpi} opsi={[[96, 'Layar'], [150, 'Biasa'], [300, 'Cetak']]} /></div>
    {k.bar ?? <Btn jenis="utama" penuh onClick={() => k.jalan('Mengubah halaman', async maju => { const l = r.trim() ? rentang(r, t.view.numPages) : Array.from({ length: t.view.numPages }, (_, i) => i + 1), o: Berkas[] = []; if (!l.length) throw new Error(`PDF ini hanya punya ${t.view.numPages} halaman.`); for (const [i, n] of l.entries()) { const w = (await t.view.getPage(n)).getViewport({ scale: 1 }).width; o.push(await jadiBerkas(await gambarHalaman(t.view, n, (w / 72) * dpi), t.name, `-${String(n).padStart(2, '0')}`, f)); maju((i + 1) / l.length) } setJadi(o) })}>Ubah jadi gambar</Btn>}
    <Hasil files={jadi} dari="pdf-gambar" />
  </>
}
