import { useEffect, useRef, useState } from 'react'
import { ArrowsHorizontal, Play, Stop, X } from '@phosphor-icons/react'
import { Angka2, Btn, Catatan, IkonBtn, Kolom, Langkah, Pilih, Saklar } from '../ui/kit'
import { kecerahan, pantauLokasi } from '../lib/hp'
import { Rute, type Titik } from '../lib/geo'
import { useStored } from '../lib/store'
import { bip, audioCtx } from '../lib/audio'
import { getar, layarMenyala } from '../lib/notif'
import { durasi, num } from '../lib/format'

export default function Spidometer() {
  const [on, setOn] = useState(false), [hud, setHud] = useState(false), [cermin, setCermin] = useStored('spido-cermin', true), [batas, setBatas] = useStored('spido-batas', 80), [bunyi, setBunyi] = useStored('spido-bunyi', false), [sat, setSat] = useStored<'km' | 'knot'>('spido-satuan', 'km'), [p, setP] = useState<Titik | null>(null), [salah, setSalah] = useState(''), rute = useRef<Rute | null>(null), mulai = useRef(0), henti = useRef(() => {}), pBunyi = useRef(0), atur = useRef({ batas, bunyi, sat }); atur.current = { batas, bunyi, sat }
  const f = sat === 'km' ? 3.6 : 1.943844, u = sat === 'km' ? 'km/jam' : 'knot', basi = !!p && Date.now() - p.t > 6000, v = p && !basi ? (p.v ?? 0) * f : 0, tampil = v < 1.5 ? 0 : v, lewat = tampil > batas
  const mati = () => { henti.current(); henti.current = () => {}; setOn(false); setHud(false); layarMenyala(false); kecerahan(-1) }
  useEffect(() => mati, []) // eslint-disable-line
  const [, tik] = useState(0); useEffect(() => { if (!on) return; const id = setInterval(() => tik(x => x + 1), 1000); return () => clearInterval(id) }, [on])
  const nyala = () => { audioCtx(); rute.current = new Rute('kendaraan'); mulai.current = Date.now(); setP(null); setSalah(''); setOn(true); layarMenyala(true); henti.current = pantauLokasi(q => { rute.current!.tambah(q); setP(q); setSalah(''); const a = atur.current; if (a.bunyi && (q.v ?? 0) * (a.sat === 'km' ? 3.6 : 1.943844) > a.batas && Date.now() - pBunyi.current > 4000) { pBunyi.current = Date.now(); bip(1100, .12); bip(1100, .12, .4, .2); getar(true) } }, setSalah) }
  const r = rute.current
  return <>{hud && <div className="hud" style={{ transform: cermin ? 'scaleY(-1)' : undefined }}><b style={{ color: lewat ? '#ff5b4d' : '#7dffb0' }}>{num(tampil)}</b><span>{u}{lewat && `, batas ${batas}`}</span><IkonBtn ikon={X} label="Tutup HUD" onClick={() => { setHud(false); kecerahan(-1) }} style={{ transform: cermin ? 'scaleY(-1)' : undefined }} /></div>}
    <div className="kotak"><div className="nilai-besar" data-testid="laju" style={{ fontSize: 128, color: lewat ? 'var(--bahaya)' : undefined }}>{num(tampil)}</div><p style={{ textAlign: 'center', fontWeight: 650, fontSize: 18 }}>{lewat ? `Lewat batas ${batas} ${u}` : u}</p>{on && !p && !salah && <p className="redup" style={{ textAlign: 'center' }}>Mencari sinyal GPS</p>}{on && basi && <p className="redup" style={{ textAlign: 'center' }}>Sinyal GPS terputus</p>}{salah && <Catatan awas>{salah}</Catatan>}<div className="aksi">{on && <Btn ikon={ArrowsHorizontal} onClick={() => { setHud(true); kecerahan(1) }}>Tampilan kaca (HUD)</Btn>}<Btn jenis={on ? '' : 'utama'} ikon={on ? Stop : Play} onClick={on ? mati : nyala}>{on ? 'Berhenti' : 'Mulai'}</Btn></div></div>
    {r && <Angka2 data={[['Jarak', `${num(r.jarak / 1000, 1)} km`], ['Paling cepat', `${num(r.puncak * f)} ${u}`], ['Rata-rata bergerak', `${num(r.waktuGerak ? (r.jarak / r.waktuGerak) * f : 0)} ${u}`], ['Lama', durasi((Date.now() - mulai.current) / 1000)]]} />}
    <div className="kotak"><Pilih label="Satuan" value={sat} on={setSat} opsi={[['km', 'km/jam'], ['knot', 'knot']]} /><Kolom baris label="Batas kecepatan"><Langkah label="Batas kecepatan" value={batas} on={setBatas} min={10} max={200} step={5} /></Kolom><Saklar label="Bunyikan peringatan" value={bunyi} on={setBunyi} /><Saklar label="Balik untuk pantulan kaca" hint="Taruh HP di dasbor, angkanya terbaca di kaca depan. Paling jelas malam hari." value={cermin} on={setCermin} /></div>
    <Catatan>Kecepatan dari GPS biasanya 2 sampai 7% lebih rendah daripada spidometer kendaraan, karena spidometer sengaja dilebihkan. Atur sebelum jalan, jangan sambil menyetir.</Catatan></>
}
