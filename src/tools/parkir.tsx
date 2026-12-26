import { useEffect, useState } from 'react'
import { ArrowUp, Camera, MapPin } from '@phosphor-icons/react'
import { Btn, Catatan, Kolom, Kosong, Teks, useKerja } from '../ui/kit'
import { LembarKamera } from '../ui/lembar-kamera'
import { Galeri } from '../ui/foto'
import { kabar, terhapus } from '../ui/dialog'
import { useStored } from '../lib/store'
import { izinGerak, posisi, useKompas, useLokasi } from '../lib/hp'
import { arah, deklinasi, jarak, jarakTeks, mataAngin, tautanPeta, type Titik } from '../lib/geo'
import { jam } from '../lib/format'

export interface Parkir { t: number; p: Titik | null; ket: string; foto: string[] }
export default function DiManaParkir() {
  const [x, setX] = useStored<Parkir | null>('parkir', null), [cam, setCam] = useState(false), [cari, setCari] = useState(false), { p, salah } = useLokasi(cari && !!x?.p), kom = useKompas(cari && !!x?.p), k = useKerja(), [, tik] = useState(0)
  useEffect(() => { const id = setInterval(() => tik(n => n + 1), 20_000); return () => clearInterval(id) }, [])
  // Waktu dan catatannya disimpan dulu; lokasi menyusul, karena di basemen GPS sering tidak dapat.
  const simpan = () => k.jalan('Mencatat lokasi', async () => { const t = Date.now(); setX({ t, p: null, ket: '', foto: [] }); setCari(false); try { const q = await posisi(15, 10); setX(o => (o?.t === t ? { ...o, p: q } : o)) } catch { kabar('GPS tidak dapat di sini. Foto tiang atau nomor lantainya.', true) } })
  if (!x) return <Kosong ikon={MapPin} judul="Baru parkir?" aksi={<Btn jenis="utama" onClick={simpan}>Parkir di sini</Btn>}>Ketuk sekali. Nanti Laci menunjukkan jarak dan arah baliknya.</Kosong>
  const mnt = Math.floor((Date.now() - x.t) / 6e4), d = p && x.p ? jarak(p, x.p) : 0, a = p && x.p ? arah(p, x.p) : 0, putar = kom && p ? a - kom.arah - deklinasi(p) : 0
  return <><div className="kotak"><div className="jawab"><span>Parkir sejak {jam(x.t)}</span><b data-testid="lama-parkir">{mnt < 60 ? `${mnt} menit` : `${Math.floor(mnt / 60)} jam ${mnt % 60} mnt`}</b>{x.ket && <span style={{ color: 'var(--tinta)', fontSize: 20, fontWeight: 700 }}>{x.ket}</span>}</div>{k.bar}
      {cari && x.p && <div className="jawab" data-testid="arah-parkir">{!p ? <span>{salah || 'Mencari posisimu'}</span> : <>{kom && <ArrowUp size={120} weight="bold" style={{ transform: `rotate(${putar}deg)` }} />}<b>{jarakTeks(d)}</b><span>{d <= p.acc + 5 ? 'Sudah dekat. Lihat sekelilingmu.' : `ke arah ${mataAngin(a)}, GPS meleset sampai ${Math.round(p.acc)} m`}</span></>}</div>}
      <div className="aksi">{x.p && !cari && <Btn jenis="utama" onClick={async () => { await izinGerak(); setCari(true) }}>Tunjukkan arah</Btn>}{x.p && <a className="btn" href={tautanPeta(x.p)} target="_blank" rel="noreferrer">Buka di peta</a>}</div>{!x.p && !k.sibuk && <Catatan>Lokasi GPS tidak tercatat. Andalkan foto dan catatannya.</Catatan>}</div>
    <div className="kotak"><Kolom label="Catatan"><Teks value={x.ket} on={ket => setX({ ...x, ket })} placeholder="Lantai B2, tiang F14" maxLength={80} /></Kolom>{x.foto.length > 0 && <Galeri ks={x.foto} hapus={f => setX({ ...x, foto: x.foto.filter(y => y !== f) })} />}<Btn ikon={Camera} onClick={() => setCam(true)}>Foto sekitarnya</Btn></div>
    <Btn penuh onClick={() => { const l = x; setX(null); setCari(false); terhapus('Catatan parkir dihapus', () => setX(l)) }}>Sudah ketemu</Btn>
    <LembarKamera buka={cam} tutup={() => setCam(false)} satu on={f => setX(o => (o ? { ...o, foto: [...o.foto, f] } : o))} judul="Foto tempat parkir" /></>
}
