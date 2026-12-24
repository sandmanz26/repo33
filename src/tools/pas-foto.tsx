import { useEffect, useRef, useState } from 'react'
import { AmbilBerkas, Btn, Catatan, Geser, Hasil, Langkah, Kolom, Pilih, useKerja } from '../ui/kit'
import { KuasMasker } from '../ui/kuas'
import { denganDpi, ctx2d, kanvas, keBlob, keTarget, muatGambar } from '../lib/image'
import { masker, potong } from '../lib/matte'
import { jadiPdf, PDFDocument } from '../lib/pdf'
import type { Berkas } from '../lib/files'

const UK = { '2x3': [20, 30], '3x4': [30, 40], '4x6': [40, 60], paspor: [35, 45] } as const
const LATAR = [['#db1514', 'Merah'], ['#0a6fd6', 'Biru'], ['#ffffff', 'Putih'], ['', 'Latar asli']] as const
const KERTAS = { '4r': [102, 152], a4: [210, 297] } as const
const px = (mm: number) => Math.round((mm / 25.4) * 300)

export default function PasFoto() {
  const [a, setA] = useState<HTMLCanvasElement | null>(null), [m, setM] = useState<HTMLCanvasElement | null>(null), [p, setP] = useState<HTMLCanvasElement | null>(null), [warna, setWarna] = useState('#db1514'), [uk, setUk] = useState<keyof typeof UK>('3x4'), [zoom, setZoom] = useState(1), [pos, setPos] = useState({ x: .5, y: .5 }), [kuas, setKuas] = useState(false)
  const [kb, setKb] = useState(200), [kertas, setKertas] = useState<keyof typeof KERTAS>('4r'), [n, setN] = useState(8), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja(), ref = useRef<HTMLCanvasElement>(null), seret = useRef<[number, number] | null>(null)
  const buka = ([f]: File[]) => k.jalan('Memisahkan orang dari latar', async () => {
    const c = await muatGambar(f, 3000), msk = await masker(c), d = ctx2d(msk, true).getImageData(0, 0, c.width, c.height).data
    // Posisi awal: cari puncak kepala dan lebar kepala, lalu sisakan ruang di atasnya.
    let atas = 0; cari: for (let y = 0; y < c.height; y += 2) { let q = 0; for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 160 && ++q > c.width * .02) { atas = y; break cari } }
    const lebarDi = (y: number) => { let l = -1, r = -1; for (let x = 0; x < c.width; x += 2) if (d[(Math.min(c.height - 1, y | 0) * c.width + x) * 4 + 3] > 128) { if (l < 0) l = x; r = x } return [l, r] }
    const [l, r] = lebarDi(atas + c.height * .1), kepala = Math.max(r - l, c.width * .1), tinggi = Math.min(c.height, kepala * 2.6), dasar = Math.min(c.width / .75, c.height)
    setZoom(Math.min(4, Math.max(1, dasar / tinggi))); setPos({ x: l < 0 ? .5 : (l + r) / 2 / c.width, y: (atas + tinggi * .4) / c.height }); setA(c); setM(msk); setJadi([])
  })
  useEffect(() => { if (a && m) setP(potong(a, m)) }, [a, m])
  const [mw, mh] = UK[uk], rasio = mw / mh
  const bingkai = (W: number, H: number) => {
    const o = kanvas(W, H), x = ctx2d(o), s = a!, src = warna ? p! : s, h = Math.min(s.width / rasio, s.height) / zoom, w = h * rasio, cx = pos.x * s.width, cy = pos.y * s.height
    const X = Math.max(0, Math.min(s.width - w, cx - w / 2)), Y = Math.max(warna ? -h * .12 : 0, Math.min(s.height - h, cy - h / 2))
    x.fillStyle = warna || '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(src, -X * (W / w), -Y * (H / h), s.width * (W / w), s.height * (H / h)); return o
  }
  useEffect(() => { if (!a || !p || !ref.current) return; const o = bingkai(480, 480 / rasio), c = ref.current, x = c.getContext('2d')!; c.width = o.width; c.height = o.height; x.drawImage(o, 0, 0); x.strokeStyle = warna === '#ffffff' ? 'rgb(0 0 0 / .4)' : 'rgb(255 255 255 / .75)'; x.lineWidth = 2; x.setLineDash([8, 7]); x.beginPath(); x.ellipse(240, o.height * .41, 118, o.height * .25, 0, 0, 7); x.stroke(); setJadi([]) }, [a, p, warna, uk, zoom, pos]) // eslint-disable-line
  if (!a || !m) return <>{k.bar ?? <AmbilBerkas terima={['gambar']} kamera on={buka} label="Pilih foto setengah badan" />}<Catatan>Berdiri menghadap jendela, baju berkerah, dan jangan memakai warna yang sama dengan latar pilihanmu.</Catatan></>
  const muat = (() => { const [KW, KH] = KERTAS[kertas], g = 2, t = (W: number, H: number) => Math.floor((W - 6 + g) / (mw + g)) * Math.floor((H - 6 + g) / (mh + g)); return t(KH, KW) > t(KW, KH) ? { W: KH, H: KW, n: t(KH, KW) } : { W: KW, H: KH, n: t(KW, KH) } })(), isi = Math.min(n, muat.n)
  const lembar = () => { const { W, H } = muat, o = kanvas(px(W), px(H)), x = ctx2d(o), f = bingkai(px(mw), px(mh)), kol = Math.floor((W - 6 + 2) / (mw + 2)), jarak = px(2), bar = Math.ceil(isi / kol), x0 = (o.width - kol * f.width - (kol - 1) * jarak) / 2, y0 = (o.height - bar * f.height - (bar - 1) * jarak) / 2; x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); for (let i = 0; i < isi; i++) { const X = Math.round(x0) + (i % kol) * (f.width + jarak), Y = Math.round(y0) + Math.floor(i / kol) * (f.height + jarak); x.drawImage(f, X, Y); x.strokeStyle = '#b5bbbf'; x.lineWidth = 1; x.strokeRect(X - .5, Y - .5, f.width + 1, f.height + 1) } return o }
  return <>
    <div className="panggung"><canvas ref={ref} aria-label="Geser untuk mengatur posisi" data-testid="pasfoto" style={{ cursor: 'move' }} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seret.current = [e.clientX, e.clientY] }} onPointerUp={() => { seret.current = null }}
      onPointerMove={e => { if (!seret.current) return; const r = e.currentTarget.getBoundingClientRect(), h = Math.min(a.width / rasio, a.height) / zoom, dx = ((e.clientX - seret.current[0]) / r.width) * h * rasio, dy = ((e.clientY - seret.current[1]) / r.height) * h; seret.current = [e.clientX, e.clientY]; setPos(q => ({ x: Math.min(1, Math.max(0, q.x - dx / a.width)), y: Math.min(1, Math.max(0, q.y - dy / a.height)) })) }} /></div>
    <div className="kotak"><p className="redup">Geser foto sampai wajah pas di garis oval. Garisnya tidak ikut tercetak.</p><Geser label="Perbesar" value={zoom} on={setZoom} min={1} max={4} step={.02} tampil={`${Math.round(zoom * 100)}%`} />
      <Pilih label="Warna latar" value={warna} on={setWarna} opsi={LATAR} /><Pilih label="Ukuran" value={uk} on={setUk} opsi={[['2x3', '2 × 3'], ['3x4', '3 × 4'], ['4x6', '4 × 6'], ['paspor', '3,5 × 4,5']]} /></div>
    {kuas ? <KuasMasker asli={a} mask={m} on={setM} /> : <Btn onClick={() => setKuas(true)}>Rapikan tepi dengan kuas</Btn>}
    <div className="kotak"><h2>Untuk diunggah</h2><Pilih label="Ukuran berkas" value={kb} on={setKb} opsi={[[100, '≤ 100 KB'], [200, '≤ 200 KB'], [500, '≤ 500 KB'], [0, 'Terbaik']]} />
      {k.bar ?? <Btn jenis="utama" onClick={() => k.jalan('Membuat pas foto', async () => { const s = uk === '2x3' ? 2 : 1.5, c = bingkai(px(mw) * s, px(mh) * s), b = kb ? (await keTarget(c, 'image/jpeg', kb * 1024)).blob : await keBlob(c, 'image/jpeg', .96); setJadi([{ name: `pas-foto-${uk}.jpg`, blob: await denganDpi(b, 300 * s) }]) })}>Buat berkas JPG</Btn>}</div>
    <div className="kotak"><h2>Untuk dicetak</h2><Pilih label="Kertas" value={kertas} on={setKertas} opsi={[['4r', 'Foto 4R'], ['a4', 'A4']]} /><Kolom baris label="Jumlah" hint={`Muat sampai ${muat.n} lembar`}><Langkah label="jumlah foto" value={isi} on={setN} min={1} max={muat.n} /></Kolom>
      {!k.bar && <div className="aksi"><Btn onClick={() => k.jalan('Menyusun lembar cetak', async () => setJadi([{ name: `cetak-${uk}-${kertas}.jpg`, blob: await denganDpi(await keBlob(lembar(), 'image/jpeg', .95)) }]))}>Lembar JPG</Btn><Btn onClick={() => k.jalan('Menyusun lembar cetak', async () => { const c = lembar(), d = await PDFDocument.create(), w = (muat.W / 25.4) * 72, h = (muat.H / 25.4) * 72, pg = d.addPage([w, h]); pg.drawImage(await d.embedJpg(await (await keBlob(c, 'image/jpeg', .95)).arrayBuffer()), { x: 0, y: 0, width: w, height: h }); setJadi([{ name: `cetak-${uk}-${kertas}.pdf`, blob: await jadiPdf(d) }]) })}>Lembar PDF</Btn></div>}
      <p className="redup kecil-teks">Cetak di ukuran asli (100%), bukan “sesuaikan halaman”.</p></div>
    <Hasil files={jadi} dari="pas-foto" /><Btn onClick={() => { setA(null); setM(null); setP(null); setKuas(false) }}>Foto lain</Btn>
  </>
}
