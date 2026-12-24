import { useState } from 'react'
import { AmbilBerkas, Btn, Catatan, Hasil, Pilih, Saklar, useKerja, Desimal, Kolom } from '../ui/kit'
import { bukaPdf, kompresPdf, type Terbuka } from '../lib/pdf'
import { namaDasar, type Berkas } from '../lib/files'
import { bytes, num } from '../lib/format'

export default function KompresPdf() {
  const [t, setT] = useState<Terbuka | null>(null), [mode, setMode] = useState('1'), [kb, setKb] = useState(500), [raster, setRaster] = useState(true), [h, setH] = useState<{ f: Berkas[]; teksHilang: boolean; target?: number } | null>(null), k = useKerja()
  if (!t) return k.bar ?? <AmbilBerkas terima={['pdf']} on={([f]) => k.jalan('Membuka PDF', async () => setT(await bukaPdf(f)))} />
  const asal = t.bytes.length, target = { t200: 200, t500: 500, t1: 1024, t2: 2048, isi: kb }[mode]
  const jalan = () => k.jalan('Mengompres', async maju => { const r = await kompresPdf(t, target ? { target: target * 1024, bolehRaster: raster } : { tingkat: Number(mode) }, maju); setH({ f: [{ name: namaDasar(t.name) + '-kecil.pdf', blob: r.blob }], teksHilang: r.teksHilang, target: target && target * 1024 }) })
  const jadi = h?.f[0].blob.size ?? 0
  return <>
    <div className="kotak"><h2>{t.name}</h2><p className="redup">{t.view.numPages} halaman, {bytes(asal)}</p>
      <Pilih label="Tingkat kompresi" value={mode} on={m => { setMode(m); setH(null) }} opsi={[['0', 'Ringan'], ['1', 'Sedang'], ['2', 'Kuat'], ['t200', '≤ 200 KB'], ['t500', '≤ 500 KB'], ['t1', '≤ 1 MB'], ['t2', '≤ 2 MB'], ['isi', 'Isi sendiri']]} />
      {mode === 'isi' && <Kolom label="Ukuran maksimal"><Desimal ribuan value={kb} on={setKb} akhiran="KB" /></Kolom>}
      {target && <Saklar label="Boleh ubah halaman jadi gambar" hint="Hanya dipakai kalau cara biasa belum cukup. Teksnya jadi tidak bisa disalin." value={raster} on={v => { setRaster(v); setH(null) }} />}
    </div>
    {k.bar ?? <div className="aksi"><Btn jenis="utama" onClick={jalan}>Kompres</Btn><Btn onClick={() => { setT(null); setH(null) }}>Ganti PDF</Btn></div>}
    {h && (jadi >= asal ? <Catatan>PDF ini sudah sekecil mungkin dengan pilihan ini{asal < 3e5 || !h.target ? '. Isinya kemungkinan besar teks, bukan foto' : ''}. Coba tingkat yang lebih kuat{!raster && target ? ' atau izinkan halaman jadi gambar' : ''}.</Catatan> : <>
      {h.target && jadi > h.target && <Catatan awas>Belum sampai {bytes(h.target)}. Ini ukuran terkecil yang masih terbaca. Coba bagi PDF-nya dengan “Atur halaman PDF”.</Catatan>}
      <Hasil files={h.f} dari="kompres-pdf" info={<>{bytes(asal)} menjadi <b>{bytes(jadi)}</b>, hemat {num((1 - jadi / asal) * 100)}%.{h.teksHilang && ' Halaman diubah jadi gambar, teksnya tidak bisa disalin lagi.'}</>} /></>)}
  </>
}
