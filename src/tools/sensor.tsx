import { useEffect, useRef, useState } from 'react'
import { ArrowUUpLeft } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, Hasil, Pilih, useKerja } from '../ui/kit'
import { ctx2d, jadiBerkas, kanvas, muatGambar } from '../lib/image'
import type { Berkas } from '../lib/files'

interface Kotak { x: number; y: number; w: number; h: number; gaya: 'hitam' | 'putih' | 'mosaik' }
function terapkan(src: HTMLCanvasElement, ks: Kotak[]) {
  const o = kanvas(src.width, src.height), x = ctx2d(o); x.drawImage(src, 0, 0)
  for (const k of ks) {
    const r = [k.x * o.width, k.y * o.height, k.w * o.width, k.h * o.height].map(Math.round)
    if (k.gaya !== 'mosaik') { x.fillStyle = k.gaya === 'hitam' ? '#000' : '#fff'; x.fillRect(r[0], r[1], r[2], r[3]); continue }
    // Mosaik kasar: paling banyak 6 kotak di sisi terpendek, supaya angka tidak bisa ditebak dari polanya.
    const b = Math.max(12, Math.min(r[2], r[3]) / 5), t = kanvas(Math.max(1, r[2] / b), Math.max(1, r[3] / b)), T = ctx2d(t); T.imageSmoothingQuality = 'high'; T.drawImage(src, r[0], r[1], r[2], r[3], 0, 0, t.width, t.height); x.imageSmoothingEnabled = false; x.drawImage(t, r[0], r[1], r[2], r[3]); x.imageSmoothingEnabled = true
  }
  return o
}
export default function Sensor() {
  const [a, setA] = useState<{ c: HTMLCanvasElement; nama: string } | null>(null), [ks, setKs] = useState<Kotak[]>([]), [gaya, setGaya] = useState<Kotak['gaya']>('hitam'), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), ref = useRef<HTMLCanvasElement>(null), awal = useRef<[number, number] | null>(null), kini = useRef<Kotak | null>(null)
  const lukis = () => { if (!a || !ref.current) return; const o = terapkan(a.c, kini.current ? [...ks, kini.current] : ks), c = ref.current, s = Math.min(1, 1200 / Math.max(o.width, o.height)); c.width = o.width * s; c.height = o.height * s; c.getContext('2d')!.drawImage(o, 0, 0, c.width, c.height) }
  useEffect(() => { lukis(); setJadi([]) }, [a, ks]) // eslint-disable-line
  if (!a) return k.bar ?? <AmbilBerkas terima={['gambar']} kamera on={([f]) => k.jalan('Membuka foto', async () => setA({ c: await muatGambar(f, 4000), nama: f.name }))} label="Pilih foto" />
  const pos = (e: React.PointerEvent): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))] }
  return <>
    <Pilih label="Gaya sensor" value={gaya} on={setGaya} opsi={[['hitam', 'Blok hitam'], ['putih', 'Blok putih'], ['mosaik', 'Mosaik']]} />
    <div className="panggung"><canvas ref={ref} aria-label="Tarik kotak di atas bagian yang ingin ditutup" data-testid="sensor" style={{ cursor: 'crosshair' }} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); awal.current = pos(e) }} onPointerMove={e => { if (!awal.current) return; const [x0, y0] = awal.current, [x, y] = pos(e); kini.current = { x: Math.min(x0, x), y: Math.min(y0, y), w: Math.abs(x - x0), h: Math.abs(y - y0), gaya }; lukis() }} onPointerUp={() => { const q = kini.current; awal.current = kini.current = null; if (q && q.w * a.c.width >= 2 && q.h * a.c.height >= 2) setKs(o => [...o, q]); else lukis() }} onPointerCancel={() => { awal.current = kini.current = null; lukis() }} /></div>
    <p className="redup">Tarik kotak di atas NIK, alamat, wajah, atau nomor rekening.</p>
    {ks.some(x => x.gaya === 'mosaik') && <Catatan>Untuk nomor dan teks, blok hitam lebih aman. Mosaik cocok untuk wajah dan latar.</Catatan>}
    {k.bar ?? <div className="aksi"><Btn ikon={ArrowUUpLeft} disabled={!ks.length} onClick={() => setKs(o => o.slice(0, -1))}>Urungkan</Btn><Btn jenis="utama" disabled={!ks.length} onClick={() => k.jalan('Menyimpan', async () => setJadi([await jadiBerkas(terapkan(a.c, ks), a.nama, '-sensor')]))}>Simpan foto</Btn></div>}
    <Hasil files={jadi} dari="sensor" info="Bagian yang ditutup sudah dibuang dari gambar, dan lokasi foto ikut terhapus." /><Btn onClick={() => { setA(null); setKs([]) }}>Foto lain</Btn>
  </>
}
