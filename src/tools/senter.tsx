import { useEffect, useRef, useState } from 'react'
import { Flashlight, X } from '@phosphor-icons/react'
import { Btn, Catatan, IkonBtn, Pilih } from '../ui/kit'
import { Hp, kecerahan } from '../lib/hp'
import { native } from '../lib/files'
import { layarMenyala } from '../lib/notif'

/** SOS dalam satuan 200 ms: nyala, padam, nyala, dan seterusnya. */
const SOS = [1, 1, 1, 1, 1, 3, 3, 1, 3, 1, 3, 3, 1, 1, 1, 1, 1, 7], WARNA = [['#ffffff', 'Putih'], ['#ffb765', 'Hangat'], ['#ff2a1a', 'Merah'], ['#2f6bff', 'Biru']] as const
export default function Senter() {
  const [on, setOn] = useState<'' | 'nyala' | 'sos'>(''), [salah, setSalah] = useState(''), [w, setW] = useState<string | null>(null), trek = useRef<MediaStreamTrack | null>(null)
  const lampu = async (v: boolean) => { if (native) return Hp.senter({ on: v }); if (!trek.current) { if (!v) return; const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }), t = s.getVideoTracks()[0]; if (!(t.getCapabilities?.() as { torch?: boolean })?.torch) { t.stop(); throw new Error('tanpa') } trek.current = t } await trek.current.applyConstraints({ advanced: [{ torch: v } as MediaTrackConstraintSet] }) }
  useEffect(() => { let hidup = true, id = 0; if (!on) return; setSalah(''); const gagal = () => { if (hidup) { setOn(''); setSalah('Lampu kamera tidak bisa dinyalakan dari sini. Pakai lampu layar di bawah.') } }
    if (on === 'nyala') lampu(true).catch(gagal); else { let i = 0; const f = () => { if (!hidup) return; lampu(i % 2 === 0).then(() => { id = window.setTimeout(f, SOS[i++ % SOS.length] * 200) }, gagal) }; f(); layarMenyala(true, 'senter') }
    return () => { hidup = false; clearTimeout(id); layarMenyala(false, 'senter'); lampu(false).catch(() => {}).finally(() => { trek.current?.stop(); trek.current = null }) } }, [on]) // eslint-disable-line
  useEffect(() => { if (!w) return; kecerahan(1); layarMenyala(true, 'lampu'); return () => { kecerahan(-1); layarMenyala(false, 'lampu') } }, [w])
  return <><button type="button" className="ketuk-besar" aria-pressed={!!on} aria-label={on ? 'Matikan senter' : 'Nyalakan senter'} onClick={() => setOn(on ? '' : 'nyala')} style={on ? undefined : { background: 'var(--muka)', color: 'var(--tinta)' }}><Flashlight size={92} weight={on ? 'fill' : 'regular'} /><span style={{ fontSize: 20, fontWeight: 700 }}>{on ? 'Ketuk untuk mematikan' : 'Ketuk untuk menyalakan'}</span></button>{salah && <Catatan awas>{salah}</Catatan>}
    <Pilih label="Kedipan" value={on === 'sos' ? 1 : 0} on={v => setOn(v ? 'sos' : on ? 'nyala' : '')} opsi={[[0, 'Tidak'], [1, 'SOS darurat']]} />
    <div className="kotak"><h2>Lampu layar</h2><p className="redup">Cahaya lembut untuk membaca, menerangi wajah, atau menyusui malam hari.</p><div className="aksi">{WARNA.map(([c, n]) => <Btn key={c} style={{ flex: '1 1 40%' }} onClick={() => setW(c)}><i style={{ width: 20, height: 20, borderRadius: 10, background: c, boxShadow: '0 0 0 1px var(--garis)' }} />{n}</Btn>)}</div></div>
    {w && <div className="layar-penuh" style={{ background: w }} data-testid="lampu" onClick={() => setW(null)}><IkonBtn className="tutup" ikon={X} label="Matikan lampu layar" onClick={() => setW(null)} /></div>}</>
}
