import { useState } from 'react'
import { Crosshair, MapPin } from '@phosphor-icons/react'
import { Btn, Lembar, Teks, useKerja } from './kit'
import { KOTA } from '../lib/langit'
import { posisi } from '../lib/hp'
import { jarak } from '../lib/geo'
import { useStored } from '../lib/store'
import { num } from '../lib/format'

export interface Tempat { nama: string; lat: number; lon: number; zona: number; gps?: boolean }
export const WIB: Record<number, string> = { 7: 'WIB', 8: 'WITA', 9: 'WIT' }
export const namaZona = (z: number) => WIB[z] ?? `UTC${z < 0 ? '−' : '+'}${num(Math.abs(z), 2)}`
/** Tempat yang sama dipakai alat Salat dan Matahari. */
export const useTempat = () => useStored<Tempat>('tempat', KOTA[0])
export function PilihTempat() {
  const [t, setT] = useTempat(), [buka, setBuka] = useState(false), [q, setQ] = useState(''), k = useKerja()
  const gps = () => k.jalan('Mencari lokasi', async () => { const p = await posisi(100, 10), d = KOTA.map(x => ({ x, d: jarak(x, p) })).sort((a, b) => a.d - b.d)[0]; setT({ nama: d.d < 30_000 ? d.x.nama : d.d < 150_000 ? `Dekat ${d.x.nama}` : 'Lokasi GPS', lat: Number(p.lat.toFixed(4)), lon: Number(p.lon.toFixed(4)), zona: -new Date().getTimezoneOffset() / 60, gps: true }); setBuka(false) })
  return <><Btn ikon={MapPin} onClick={() => setBuka(true)}>{t.nama}, {namaZona(t.zona)}</Btn><Lembar buka={buka} tutup={() => setBuka(false)} judul="Tempat">{k.bar ?? <Btn jenis="utama" ikon={Crosshair} onClick={gps}>Pakai lokasi HP ini</Btn>}<Teks type="search" value={q} on={setQ} placeholder="Atau cari kota" aria-label="Cari kota" /><ul className="daftar">{KOTA.filter(x => x.nama.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.nama.localeCompare(b.nama)).map(x => <li key={x.nama}><button type="button" className="utama-b" onClick={() => { setT(x); setBuka(false); setQ('') }}><b>{x.nama}</b><small>{WIB[x.zona]}</small></button></li>)}</ul></Lembar></>
}
