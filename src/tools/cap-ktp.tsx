import { useEffect, useState } from 'react'
import { AmbilBerkas, Btn, Geser, Hasil, Kanvas, Kolom, Pilih, Saklar, Teks, useKerja } from '../ui/kit'
import { ctx2d, jadiBerkas, kanvas, muatGambar } from '../lib/image'
import { tgl, ymd } from '../lib/format'
import type { Berkas } from '../lib/files'

export function capGambar(src: HTMLCanvasElement, teks: string, o: { op: number; warna: string; rapat: number }) {
  const c = kanvas(src.width, src.height), x = ctx2d(c), L = Math.max(c.width, c.height), sz = Math.max(13, (L / 34) * (o.rapat === 2 ? .85 : 1.1))
  x.drawImage(src, 0, 0); x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-.42); x.font = `700 ${sz}px 'Schibsted Grotesk Variable', sans-serif`; x.textBaseline = 'middle'
  const w = x.measureText(teks).width + sz * 2.2, D = Math.hypot(c.width, c.height) / 2, bar = sz * (o.rapat === 2 ? 2.5 : 3.6)
  x.globalAlpha = o.op / 100
  for (let y = -D, r = 0; y < D; y += bar, r++) for (let X = -D - (r % 2) * (w / 2); X < D; X += w) { x.lineWidth = sz / 9; x.strokeStyle = o.warna === '#ffffff' ? 'rgb(0 0 0 / .55)' : 'rgb(255 255 255 / .7)'; x.strokeText(teks, X, y); x.fillStyle = o.warna; x.fillText(teks, X, y) }
  x.restore(); return c
}
export default function CapKtp() {
  const [a, setA] = useState<{ c: HTMLCanvasElement; nama: string } | null>(null), [untuk, setUntuk] = useState('verifikasi akun'), [siapa, setSiapa] = useState(''), [tanggal, setTanggal] = useState(true), [op, setOp] = useState(38), [warna, setWarna] = useState('#a81c2b'), [rapat, setRapat] = useState(2), [out, setOut] = useState<HTMLCanvasElement | null>(null), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const teks = `HANYA UNTUK ${untuk.trim().toUpperCase() || '…'}${siapa.trim() ? ' ' + siapa.trim().toUpperCase() : ''}${tanggal ? ' · ' + tgl(ymd()) : ''}`
  useEffect(() => { if (a) { setOut(capGambar(a.c, teks, { op, warna, rapat })); setJadi([]) } }, [a, teks, op, warna, rapat])
  if (!a || !out) return k.bar ?? <AmbilBerkas terima={['gambar']} kamera on={([f]) => k.jalan('Membuka foto', async () => setA({ c: await muatGambar(f, 2400), nama: f.name }))} label="Pilih foto KTP atau dokumen" />
  return <>
    <div className="panggung" style={{ touchAction: 'auto' }}><Kanvas c={out} data-testid="ktp" /></div>
    <div className="kotak"><Kolom label="Untuk keperluan"><Teks value={untuk} on={setUntuk} maxLength={90} list="keperluan" /></Kolom><datalist id="keperluan">{['verifikasi akun', 'sewa kos', 'lamaran kerja', 'pembukaan rekening', 'sewa kendaraan', 'check-in hotel'].map(x => <option key={x} value={x} />)}</datalist><Kolom label="Diberikan kepada" hint="Makin spesifik, makin sulit dipakai ulang orang lain."><Teks value={siapa} on={setSiapa} maxLength={90} placeholder="Kos Melati Bandung" /></Kolom><Saklar label="Sertakan tanggal hari ini" value={tanggal} on={setTanggal} /></div>
    <div className="kotak"><Geser label="Kepekatan" value={op} on={setOp} min={15} max={80} tampil={op + '%'} /><Pilih label="Kerapatan" value={rapat} on={setRapat} opsi={[[1, 'Renggang'], [2, 'Rapat']]} /><Pilih label="Warna" value={warna} on={setWarna} opsi={[['#a81c2b', 'Merah'], ['#111111', 'Hitam'], ['#ffffff', 'Putih']]} /><p className="redup">Pastikan nama dan NIK masih terbaca, tetapi tulisan cap melintasi foto dan nomornya.</p></div>
    {k.bar ?? <div className="aksi"><Btn jenis="utama" onClick={() => k.jalan('Menyimpan', async () => setJadi([await jadiBerkas(out, a.nama, '-bercap', 'image/jpeg', .88)]))}>Simpan foto</Btn><Btn onClick={() => { setA(null); setOut(null) }}>Foto lain</Btn></div>}
    <Hasil files={jadi} dari="cap-ktp" />
  </>
}
