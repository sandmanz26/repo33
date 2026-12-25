import { useRef, useState } from 'react'
import { AmbilBerkas, Btn, Lembar } from './kit'
import { Kamera, type KameraRef } from './kamera'
import { capFoto, lokasiCap } from '../lib/cap'
import { keBlob, muatGambar, ubahUkuran } from '../lib/image'
import { simpanMedia } from '../lib/media'
import { getar } from '../lib/notif'
import { useLokasi } from '../lib/hp'
import type { Titik } from '../lib/geo'
import { kabar } from './dialog'

/** Kamera di dalam lembar: beberapa foto berturut-turut, langsung tersimpan. cap: baris keterangan yang dibubuhkan bersama waktu dan lokasi. */
export function LembarKamera({ buka, tutup, on, judul = 'Ambil foto', cap, satu }: { buka: boolean; tutup: () => void; on: (k: string, p: Titik | null, t: number) => void; judul?: string; cap?: string[]; satu?: boolean }) {
  const cam = useRef<KameraRef>(null), [n, setN] = useState(0), [sibuk, setSibuk] = useState(false), { p } = useLokasi(buka && !!cap)
  const simpan = async (c: HTMLCanvasElement, galeri = false) => {
    const t = Date.now(), s = Math.min(1, 1600 / Math.max(c.width, c.height)), k = s < 1 ? ubahUkuran(c, c.width * s, c.height * s) : c
    const id = await simpanMedia(await keBlob(cap && !galeri ? capFoto(k, t, [...cap, lokasiCap(p, t)]) : k, 'image/jpeg', .84)); on(id, galeri ? null : p, t); setN(x => x + 1); if (satu) selesai()
  }
  // Menutup lembar saat foto terakhir masih disimpan akan menghilangkan foto itu, jadi penutupannya menunggu.
  const kerja = useRef(false), mauTutup = useRef(false), selesai = () => { if (kerja.current) { mauTutup.current = true; return } setN(0); tutup() }
  const jalan = async (f: () => Promise<void>) => { if (kerja.current) return; kerja.current = true; setSibuk(true); try { await f() } catch (e) { kabar((e as Error).message, true) } finally { kerja.current = false; setSibuk(false); if (mauTutup.current) { mauTutup.current = false; selesai() } } }
  const jepret = () => { const c = cam.current?.ambil(); if (!c || kerja.current) return; getar(); jalan(() => simpan(c)) }
  return <Lembar buka={buka} tutup={selesai} judul={judul}><Kamera ref={cam}><button type="button" className="rana" aria-label="Jepret" onClick={jepret} /></Kamera>
    <div className="aksi"><AmbilBerkas ringkas banyak={!satu} terima={['gambar']} label="Dari galeri" on={fs => jalan(async () => { for (const f of fs) await simpan(await muatGambar(f, 1600), true) })} />{!satu && <Btn jenis="utama" disabled={sibuk} onClick={selesai}>{n ? `Selesai, ${n} foto` : 'Selesai'}</Btn>}</div></Lembar>
}
