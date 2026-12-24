import { useState } from 'react'
import { ArrowDown, ArrowUp, FilePdf, Image, X } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Hasil, IkonBtn, Kolom, Teks, useKerja } from '../ui/kit'
import { gabungkan } from '../lib/pdf'
import { jenis, type Berkas } from '../lib/files'
import { bytes } from '../lib/format'
import { kabar } from '../ui/dialog'

export default function Gabung() {
  const [fs, setFs] = useState<File[]>([]), [nama, setNama] = useState('Gabungan'), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const set = (f: (o: File[]) => File[]) => { setFs(f); setJadi([]) }
  const tukar = (i: number, j: number) => set(o => { if (j < 0 || j >= o.length) return o; const n = [...o];[n[i], n[j]] = [n[j], n[i]]; return n })
  if (!fs.length) return <AmbilBerkas terima={['pdf', 'gambar']} banyak on={setFs} />
  return <>
    <div className="kotak"><ul className="daftar">{fs.map((f, i) => <li key={i + f.name}>{jenis(f) === 'pdf' ? <FilePdf size={26} weight="duotone" /> : <Image size={26} weight="duotone" />}<span className="utama-b"><b>{f.name}</b><small>{bytes(f.size)}</small></span>
      <IkonBtn ikon={ArrowUp} label="Naikkan" disabled={!i} onClick={() => tukar(i, i - 1)} /><IkonBtn ikon={ArrowDown} label="Turunkan" disabled={i === fs.length - 1} onClick={() => tukar(i, i + 1)} /><IkonBtn ikon={X} label={`Keluarkan ${f.name}`} onClick={() => set(o => o.filter((_, x) => x !== i))} /></li>)}</ul>
      <AmbilBerkas ringkas banyak terima={['pdf', 'gambar']} on={f => set(o => [...o, ...f])} label="Tambah berkas" /></div>
    <Kolom label="Nama berkas"><Teks value={nama} on={setNama} /></Kolom>
    {k.bar ?? <Btn jenis="utama" penuh onClick={() => k.jalan('Menggabungkan', async maju => setJadi([{ name: (nama || 'Gabungan') + '.pdf', blob: await gabungkan(fs, maju, n => kabar(`${n} tadinya bersandi. Hasil gabungan ini tidak terkunci.`, true)) }]))}>{fs.length > 1 ? `Gabungkan ${fs.length} berkas` : 'Jadikan PDF'}</Btn>}
    <Hasil files={jadi} dari="gabung" />
  </>
}
