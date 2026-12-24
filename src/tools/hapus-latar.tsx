import { useEffect, useState } from 'react'
import { AmbilBerkas, Btn, Hasil, Kanvas, Pilih, useKerja } from '../ui/kit'
import { KuasMasker } from '../ui/kuas'
import { ctx2d, jadiBerkas, kanvas, muatGambar } from '../lib/image'
import { masker, potong } from '../lib/matte'
import type { Berkas } from '../lib/files'

const WARNA = [['', 'Transparan'], ['#ffffff', 'Putih'], ['#000000', 'Hitam'], ['#db1514', 'Merah'], ['#0a6fd6', 'Biru'], ['#f4bb24', 'Kuning'], ['#dfe3e5', 'Abu-abu']] as const
export default function HapusLatar() {
  const [a, setA] = useState<{ c: HTMLCanvasElement; nama: string } | null>(null), [m, setM] = useState<HTMLCanvasElement | null>(null), [w, setW] = useState(''), [pas, setPas] = useState<'asli' | 'kotak'>('asli'), [kuas, setKuas] = useState(false), [out, setOut] = useState<HTMLCanvasElement | null>(null), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const buka = ([f]: File[]) => k.jalan('Memisahkan objek dari latar', async () => { const c = await muatGambar(f, 3500); setA({ c, nama: f.name }); setM(await masker(c)); setJadi([]) })
  useEffect(() => {
    if (!a || !m) return; const p = potong(a.c, m); let o = kanvas(p.width, p.height)
    if (pas === 'kotak') { // Bingkai persegi ala foto produk: objek di tengah, sisakan tepi 8%.
      const d = ctx2d(m, true).getImageData(0, 0, m.width, m.height).data; let x0 = m.width, y0 = m.height, x1 = 0, y1 = 0
      for (let y = 0; y < m.height; y += 2) for (let x = 0; x < m.width; x += 2) if (d[(y * m.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
      if (x1 > x0) { const s = Math.max(x1 - x0, y1 - y0) * 1.16; o = kanvas(s, s); const x = ctx2d(o); if (w) { x.fillStyle = w; x.fillRect(0, 0, s, s) } x.drawImage(p, (s - (x1 - x0)) / 2 - x0, (s - (y1 - y0)) / 2 - y0); setOut(o); setJadi([]); return }
    }
    const x = ctx2d(o); if (w) { x.fillStyle = w; x.fillRect(0, 0, o.width, o.height) } x.drawImage(p, 0, 0); setOut(o); setJadi([])
  }, [a, m, w, pas])
  if (!a || !m) return k.bar ?? <AmbilBerkas terima={['gambar']} kamera on={buka} label="Pilih foto" />
  return <>
    {out && <div className="panggung catur" style={{ touchAction: 'auto' }}><Kanvas c={out} data-testid="hasil-latar" /></div>}
    <div className="kotak"><h2>Latar baru</h2><div className="warna-pil">{WARNA.map(([v, n]) => <button type="button" key={n} aria-label={n} title={n} aria-pressed={v === w} className={v ? '' : 'catur'} style={v ? { background: v } : undefined} onClick={() => setW(v)} />)}<label className="btn kecil">Warna lain<input type="color" value={w || '#ffffff'} onChange={e => setW(e.target.value)} style={{ width: 28, height: 28, padding: 0, border: 0 }} /></label></div>
      <Pilih label="Bingkai" value={pas} on={setPas} opsi={[['asli', 'Ukuran asli'], ['kotak', 'Persegi untuk jualan']]} /></div>
    {kuas ? <KuasMasker asli={a.c} mask={m} on={setM} /> : <Btn onClick={() => setKuas(true)}>Rapikan dengan kuas</Btn>}
    {k.bar ?? <div className="aksi"><Btn jenis="utama" onClick={() => k.jalan('Menyimpan', async () => setJadi([await jadiBerkas(out!, a.nama, '-tanpa-latar', w ? 'image/jpeg' : 'image/png', .95)]))}>{w ? 'Buat JPG' : 'Buat PNG transparan'}</Btn><Btn onClick={() => { setA(null); setM(null); setKuas(false) }}>Foto lain</Btn></div>}
    <Hasil files={jadi} dari="hapus-latar" info={out && `${out.width} × ${out.height} piksel, resolusi penuh.`} />
  </>
}
