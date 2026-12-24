import { useState } from 'react'
import { Copy } from '@phosphor-icons/react'
import { AmbilBerkas, Area, Btn, Catatan, Hasil, Pilih, useKerja } from '../ui/kit'
import { jenis } from '../lib/files'
import { keBlob, muatGambar, ubahUkuran } from '../lib/image'
import { filter } from '../lib/scan'
import { bukaPdf, gambarHalaman } from '../lib/pdf'
import { useStored } from '../lib/store'
import { kabar } from '../ui/dialog'
import type { Berkas } from '../lib/files'

export default function FotoTeks() {
  const [bhs, setBhs] = useStored<'ind+eng' | 'ind' | 'eng'>('ocr-bahasa', 'ind+eng'), [teks, setTeks] = useState<string | null>(null), [yakin, setYakin] = useState(100), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const baca = (fs: File[]) => k.jalan('Menyiapkan mesin baca', async maju => {
    const { createWorker } = await import('tesseract.js'), v = new URL('./vendor/ocr/', document.baseURI).href, out: string[] = [], cf: number[] = []
    let i = 0, n = 1
    const w = await createWorker(bhs.split('+'), 1, { workerPath: v + 'worker.min.js', corePath: v + 'core.wasm.js', langPath: v.slice(0, -1), gzip: false, logger: m => { if (m.status === 'recognizing text') maju((i + m.progress) / n, 'Membaca tulisan') } })
    try {
      const gbr: (() => Promise<HTMLCanvasElement>)[] = []
      for (const f of fs) if (jenis(f) === 'pdf') { const t = await bukaPdf(f); for (let p = 1; p <= t.view.numPages; p++) gbr.push(() => gambarHalaman(t.view, p, 1700)) } else gbr.push(() => muatGambar(f, 2600))
      n = gbr.length
      for (; i < n; i++) { let c = await gbr[i](); const s = 1500 / Math.max(c.width, c.height); if (s > 1.15) c = ubahUkuran(c, c.width * s, c.height * s); const r = await w.recognize(await keBlob(filter(c, 'abu'), 'image/png')); out.push(r.data.text.trim()); cf.push(r.data.confidence) }
    } finally { await w.terminate() }
    const t = out.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n'); setYakin(cf.reduce((a, b) => a + b, 0) / cf.length); setTeks(t)
  })
  if (teks === null) return <>{k.bar ?? <><Pilih label="Bahasa" value={bhs} on={setBhs} opsi={[['ind+eng', 'Indonesia + Inggris'], ['ind', 'Indonesia'], ['eng', 'Inggris']]} /><AmbilBerkas terima={['gambar', 'pdf']} banyak kamera on={baca} label="Pilih foto atau PDF" /></>}</>
  return <>
    {!teks ? <Catatan awas>Tidak ada tulisan yang terbaca. Coba foto lebih dekat dan terang, atau luruskan dulu dengan “Pindai dokumen”.</Catatan> : yakin < 70 && <Catatan awas>Sebagian tulisan kurang jelas. Periksa lagi angka dan nama sebelum dipakai.</Catatan>}
    <div className="kotak"><Area value={teks} on={setTeks} rows={14} aria-label="Hasil baca" data-testid="ocr" /><p className="redup kecil-teks">{teks.split(/\s+/).filter(Boolean).length} kata. Boleh langsung diperbaiki di sini.</p>
      <div className="aksi"><Btn jenis="utama" ikon={Copy} disabled={!teks} onClick={() => navigator.clipboard.writeText(teks).then(() => kabar('Teks disalin'), () => kabar('Tidak bisa menyalin. Pilih teksnya lalu salin manual.', true))}>Salin teks</Btn><Btn disabled={!teks} onClick={() => setJadi([{ name: 'teks.txt', blob: new Blob([teks], { type: 'text/plain' }) }])}>Jadikan .txt</Btn><Btn onClick={() => { setTeks(null); setJadi([]) }}>Foto lain</Btn></div></div>
    <Hasil files={jadi} />
  </>
}
