import { useState } from 'react'
import { AmbilBerkas, Btn, Catatan, Hasil, Kolom, Saklar, Teks, useKerja } from '../ui/kit'
import { bukaPdf, jadiPdf, muatPdf, PDFDocument, type Terbuka } from '../lib/pdf'
import { namaDasar, type Berkas } from '../lib/files'
import { buatSandi } from '../lib/crypto'

export default function KunciPdf() {
  const [t, setT] = useState<Terbuka | null>(null), [s, setS] = useState(''), [lihat, setLihat] = useState(false), [cetak, setCetak] = useState(true), [salin, setSalin] = useState(true), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  if (!t) return k.bar ?? <AmbilBerkas terima={['pdf']} on={([f]) => k.jalan('Membuka PDF', async () => { setT(await bukaPdf(f)); setJadi([]) })} />
  const salinan = async () => { const src = await muatPdf(t), d = await PDFDocument.create(); for (const p of await d.copyPages(src, src.getPageIndices())) d.addPage(p); return d }
  return <>
    <div className="kotak"><h2>{t.name}</h2>
      {t.sandi !== undefined ? <><p className="redup">PDF ini terkunci, dan kata sandinya benar. Simpan salinan yang bisa dibuka tanpa kata sandi.</p>
        {k.bar ?? <Btn jenis="utama" onClick={() => k.jalan('Melepas kunci', async () => setJadi([{ name: namaDasar(t.name) + '-terbuka.pdf', blob: await jadiPdf(await salinan()) }]))}>Lepas kata sandi</Btn>}</>
        : <><Kolom label="Kata sandi baru" hint="Minimal 4 karakter. Catat dulu: tanpa kata sandi ini PDF tidak bisa dibuka lagi."><Teks type={lihat ? 'text' : 'password'} value={s} on={setS} autoComplete="new-password" /></Kolom>
          <div className="aksi kiri"><Btn kecil onClick={() => setLihat(!lihat)}>{lihat ? 'Sembunyikan' : 'Tampilkan'}</Btn><Btn kecil onClick={() => { setS(buatSandi(12, { besar: true, angka: true, simbol: false })); setLihat(true) }}>Buatkan yang kuat</Btn></div>
          <Saklar label="Boleh dicetak" value={cetak} on={setCetak} /><Saklar label="Boleh disalin teksnya" value={salin} on={setSalin} />
          {k.bar ?? <Btn jenis="utama" disabled={s.length < 4} onClick={() => k.jalan('Mengunci', async () => { const d = await salinan(); d.encrypt({ userPassword: s, ownerPassword: buatSandi(24, { besar: true, angka: true, simbol: true }), permissions: { printing: cetak ? 'highResolution' : false, copying: salin, modifying: false } } as Parameters<typeof d.encrypt>[0]); setJadi([{ name: namaDasar(t.name) + '-terkunci.pdf', blob: new Blob([await d.save({ useObjectStreams: false }) as BlobPart], { type: 'application/pdf' }) }]) })}>Kunci PDF</Btn>}</>}
    </div>
    {t.sandi === undefined && !(cetak && salin) && <Catatan>Larangan cetak dan salin dipatuhi aplikasi PDF umum, tetapi bukan pengaman mutlak. Yang benar-benar mengunci isi adalah kata sandinya.</Catatan>}
    <Hasil files={jadi} dari="kunci-pdf" /><Btn onClick={() => setT(null)}>Ganti PDF</Btn>
  </>
}
