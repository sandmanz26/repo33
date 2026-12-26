import { useEffect, useState } from 'react'
import { Geser, Saklar } from '../ui/kit'
import { Kamera } from '../ui/kamera'
import { kecerahan } from '../lib/hp'
import { layarMenyala } from '../lib/notif'

export default function Cermin() {
  const [z, setZ] = useState(1), [lampu, setLampu] = useState(false)
  useEffect(() => { layarMenyala(true, 'cermin'); return () => { layarMenyala(false, 'cermin') } }, [])
  useEffect(() => { kecerahan(lampu ? 1 : -1); return () => kecerahan(-1) }, [lampu])
  return <><div style={{ padding: lampu ? 26 : 0, background: lampu ? '#fff' : undefined, borderRadius: 14, transition: 'padding .2s' }}><div style={{ overflow: 'hidden', borderRadius: 12 }}><Kamera depan kendali={false} rasio="3 / 4" gaya={{ transform: `scale(${z})` }} /></div></div><div className="kotak"><Geser label="Perbesar" value={z} on={setZ} min={1} max={4} step={.1} tampil={`${Math.round(z * 100)}%`} /><Saklar label="Lampu di pinggir layar" hint="Untuk tempat yang gelap." value={lampu} on={setLampu} /></div><p className="redup">Tidak ada foto yang diambil atau disimpan.</p></>
}
