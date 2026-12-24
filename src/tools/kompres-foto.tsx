import { useState } from 'react'
import { X } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, Desimal, Hasil, IkonBtn, Kolom, Pilih, Geser, useKerja } from '../ui/kit'
import { EXT, keBlob, keTarget, muatGambar, pasDimensi, ubahUkuran, type Format } from '../lib/image'
import { namaDasar, type Berkas } from '../lib/files'
import { bytes, num } from '../lib/format'

export default function KompresFoto() {
  const [fs, setFs] = useState<File[]>([]), [mode, setMode] = useState('200'), [kb, setKb] = useState(300), [q, setQ] = useState(75), [sisi, setSisi] = useState(0), [dim, setDim] = useState({ w: 400, h: 600, potong: true }), [f, setF] = useState<Format>('image/jpeg'), [h, setH] = useState<{ f: Berkas[]; gagal: number; ket: string } | null>(null), k = useKerja()
  const set = <T,>(s: (v: T) => void) => (v: T) => { s(v); setH(null) }
  if (!fs.length) return k.bar ?? <AmbilBerkas terima={['gambar']} banyak on={setFs} label="Pilih foto" />
  const target = mode === 'isi' ? kb : mode === 'q' ? 0 : Number(mode)
  const jalan = () => k.jalan('Mengompres foto', async maju => {
    const o: Berkas[] = []; let gagal = 0, tetap = 0, ket = ''
    for (const [i, x] of fs.entries()) {
      let c = await muatGambar(x); if (sisi === -1) c = pasDimensi(c, dim.w, dim.h, dim.potong); else if (sisi && Math.max(c.width, c.height) > sisi) { const s = sisi / Math.max(c.width, c.height); c = ubahUkuran(c, c.width * s, c.height * s) }
      const r = target ? await keTarget(c, f, target * 1024, sisi === -1) : { blob: await keBlob(c, f, q / 100), w: c.width, h: c.height, pas: true }; if (!r.pas) gagal++
      // Kalau aslinya sudah memenuhi syarat dan mengompres ulang malah membesarkan, pakai aslinya.
      const utuh = !sisi && x.type === f && r.blob.size >= x.size && (!target || x.size <= target * 1024); if (utuh) { r.blob = x; tetap++ }
      o.push({ name: `${namaDasar(x.name)}-kecil.${EXT[r.blob.type] ?? EXT[f]}`, blob: r.blob }); ket = `${r.w} × ${r.h} piksel`; maju((i + 1) / fs.length)
    }
    setH({ f: o, gagal, ket: tetap ? (fs.length === 1 ? 'Foto ini sudah sekecil itu, jadi tidak diubah' : `${tetap} foto sudah cukup kecil, jadi tidak diubah`) : fs.length === 1 ? ket : '' })
  })
  const asal = fs.reduce((a, x) => a + x.size, 0), jadi = h?.f.reduce((a, x) => a + x.blob.size, 0) ?? 0
  return <>
    <div className="kotak"><ul className="daftar">{fs.slice(0, 5).map((x, i) => <li key={i + x.name}><span className="utama-b"><b>{x.name}</b><small>{bytes(x.size)}</small></span><IkonBtn ikon={X} label={`Keluarkan ${x.name}`} onClick={() => { setFs(o => o.filter((_, j) => j !== i)); setH(null) }} /></li>)}</ul>{fs.length > 5 && <p className="redup">dan {fs.length - 5} lainnya</p>}<AmbilBerkas ringkas banyak terima={['gambar']} on={x => { setFs(o => [...o, ...x]); setH(null) }} label="Tambah foto" /></div>
    <div className="kotak"><h2>Ukuran akhir</h2><Pilih berjudul label="Ukuran akhir" value={mode} on={set(setMode)} opsi={[['100', '≤ 100 KB'], ['200', '≤ 200 KB'], ['500', '≤ 500 KB'], ['1024', '≤ 1 MB'], ['isi', 'Isi sendiri'], ['q', 'Atur kualitas']]} />
      {mode === 'isi' && <Kolom label="Maksimal"><Desimal ribuan value={kb} on={set(setKb)} akhiran="KB" /></Kolom>}{mode === 'q' && <Geser label="Kualitas" value={q} on={set(setQ)} min={20} max={100} tampil={q + '%'} />}
      <Pilih label="Format" value={f} on={set(setF)} opsi={[['image/jpeg', 'JPG'], ['image/webp', 'WebP'], ['image/png', 'PNG']]} />
      <Pilih label="Sisi terpanjang" value={sisi} on={set(setSisi)} opsi={[[0, 'Ukuran asli'], [2048, '2048 px'], [1280, '1280 px'], [800, '800 px'], [-1, 'Dimensi tepat']]} />
      {sisi === -1 && <><div className="dua"><Kolom label="Lebar"><Desimal ribuan value={dim.w} on={w => set(setDim)({ ...dim, w: Math.min(6000, Math.round(w)) })} akhiran="px" /></Kolom><Kolom label="Tinggi"><Desimal ribuan value={dim.h} on={h => set(setDim)({ ...dim, h: Math.min(6000, Math.round(h)) })} akhiran="px" /></Kolom></div><Pilih label="Kalau bentuknya berbeda" value={dim.potong ? 'p' : 't'} on={v => set(setDim)({ ...dim, potong: v === 'p' })} opsi={[['p', 'Potong tepinya'], ['t', 'Beri tepi putih']]} /></>}
      {f === 'image/png' && target > 0 && <Catatan>PNG tidak punya pengaturan kualitas, jadi dimensinya yang dikecilkan. Untuk foto, JPG jauh lebih tajam di ukuran yang sama.</Catatan>}</div>
    {k.bar ?? <Btn jenis="utama" penuh disabled={sisi === -1 && (dim.w < 10 || dim.h < 10)} onClick={jalan}>Kompres {fs.length > 1 ? `${fs.length} foto` : 'foto'}</Btn>}
    {h && h.gagal > 0 && <Catatan awas>{h.gagal} foto belum bisa sekecil itu tanpa hancur.</Catatan>}
    {h && <Hasil files={h.f} dari="kompres-foto" info={<>{bytes(asal)} menjadi <b>{bytes(jadi)}</b>{jadi < asal && `, hemat ${num((1 - jadi / asal) * 100)}%`}. {h.ket}</>} />}
  </>
}
