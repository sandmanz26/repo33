import { useState } from 'react'
import { MapPin, ShieldCheck } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Catatan, Hasil, useKerja } from '../ui/kit'
import { bersihkan, keBlob, muatGambar, type Meta } from '../lib/image'
import { namaDasar, type Berkas } from '../lib/files'

export default function Metadata() {
  const [r, setR] = useState<{ nama: string; meta: Meta }[]>([]), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const buka = (fs: File[]) => k.jalan('Memeriksa foto', async maju => {
    const o: typeof r = [], b: Berkas[] = []
    for (const [i, f] of fs.entries()) {
      const { meta, bersih } = bersihkan(await f.arrayBuffer()), ext = f.name.match(/\.[^.]+$/)?.[0] ?? '.jpg'
      if (bersih) b.push({ name: namaDasar(f.name) + '-bersih' + ext, blob: new Blob([bersih as BlobPart], { type: f.type }) }); else b.push({ name: namaDasar(f.name) + '-bersih.jpg', blob: await keBlob(await muatGambar(f), 'image/jpeg', .95) })
      o.push({ nama: f.name, meta }); maju((i + 1) / fs.length)
    }
    setR(o); setJadi(b)
  })
  if (!r.length) return <>{k.bar ?? <AmbilBerkas terima={['gambar']} banyak on={buka} label="Pilih foto" />}<Catatan>Foto dari kamera sering menyimpan koordinat tempat pengambilannya. Kalau dikirim sebagai dokumen atau diunggah ke situs jual beli, orang lain bisa membacanya.</Catatan></>
  const gps = r.filter(x => x.meta.gps).length
  return <>
    {gps ? <Catatan awas>{gps === 1 ? 'Satu foto' : `${gps} foto`} menyimpan lokasi. Salinan di bawah sudah tidak memuatnya.</Catatan> : null}
    {r.slice(0, 20).map((x, i) => <div className="kotak" key={i}><h2 style={{ overflowWrap: 'anywhere' }}>{x.nama}</h2><div className="rinci">
      {x.meta.gps && <div><span><MapPin weight="fill" /> Lokasi</span><a href={`https://www.openstreetmap.org/?mlat=${x.meta.gps.lat}&mlon=${x.meta.gps.lon}&zoom=17`} target="_blank" rel="noreferrer">{x.meta.gps.lat.toFixed(5)}, {x.meta.gps.lon.toFixed(5)}</a></div>}
      {x.meta.kamera && <div><span>Kamera</span><span>{x.meta.kamera}</span></div>}{x.meta.waktu && <div><span>Waktu</span><span>{x.meta.waktu}</span></div>}{x.meta.perangkatLunak && <div><span>Aplikasi</span><span>{x.meta.perangkatLunak}</span></div>}
      <div><span>Yang dihapus</span><span style={{ whiteSpace: 'normal' }}>{x.meta.format === 'Lainnya' ? 'Semua, foto ditulis ulang sebagai JPG' : x.meta.bagian.length ? [...new Set(x.meta.bagian)].join(', ') : 'Tidak ada jejak'}</span></div></div>{x.meta.gps && <p className="redup kecil-teks">Mengetuk lokasi membuka openstreetmap.org, jadi titik itu dikirim ke sana.</p>}</div>)}
    <Hasil files={jadi} dari="metadata" info={<><ShieldCheck weight="fill" /> Kualitas gambar tidak berubah untuk JPG dan PNG.</>} /><Btn onClick={() => { setR([]); setJadi([]) }}>Periksa foto lain</Btn>
  </>
}
