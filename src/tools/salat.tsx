import { useEffect, useMemo, useState } from 'react'
import { BellRinging, CalendarBlank, Compass, GearSix } from '@phosphor-icons/react'
import { Btn, Catatan, Hasil, Kolom, Langkah, Lembar, Pilih, Saklar, useKerja } from '../ui/kit'
import { PilihTempat, namaZona, useTempat } from '../ui/tempat'
import { Mawar } from './matahari'
import { izinGerak, perluIzinGerak, useKompas } from '../lib/hp'
import { NAMA_SALAT, URUT_SALAT, hariZona, jadwalSalat, jamZona, matahari, type Waktu } from '../lib/langit'
import { KABAH, deklinasi, jarak, kiblat } from '../lib/geo'
import { getVal, setVal, useStored } from '../lib/store'
import { batalIngatkan, bisaIngatkan, getar, ics, ingatkan } from '../lib/notif'
import { Penulis, jadiPdf } from '../lib/pdf'
import { kepala, nomori } from '../lib/laporan'
import { durasi, geser, num, tambahBulan, tgl } from '../lib/format'
import type { Berkas } from '../lib/files'
import type { Tempat } from '../ui/tempat'
import { kabar } from '../ui/dialog'

const LIMA: Waktu[] = ['subuh', 'zuhur', 'asar', 'magrib', 'isya']
export interface OpsiS { subuh: number; isya: number; bayangan: 1 | 2; koreksi: Partial<Record<Waktu, number>>; ingat: Waktu[]; sebelum: number }
export const OPSI_AWAL: OpsiS = { subuh: 20, isya: 18, bayangan: 1, koreksi: {}, ingat: [], sebelum: 0 }
export const waktuBerikut = (t: Tempat, o: OpsiS, kini = Date.now()) => { for (const d of [0, 1]) { const j = jadwalSalat(geser(hariZona(kini, t.zona), d), t.lat, t.lon, t.zona, o); if (!j) return null; const w = LIMA.find(x => j[x] > kini); if (w) return { w, t: j[w] } } return null }
/** Pengingat dijadwalkan 6 hari ke depan karena jamnya bergeser tiap hari. Diperpanjang setiap kali aplikasi dibuka. */
let antreIngat: Promise<unknown> = Promise.resolve()
export const jadwalkanSalat = () => (antreIngat = antreIngat.then(async () => {
  if (!bisaIngatkan) return; const o = { ...OPSI_AWAL, ...getVal<Partial<OpsiS>>('salat', {}) }, t = getVal<Tempat | null>('tempat', null); if (!t) return
  const lama = getVal<string[]>('salat-ingat', []); for (const k of lama) await batalIngatkan(k); const baru: string[] = []
  if (o.ingat.length) for (let d = 0; d < 6; d++) { const h = geser(hariZona(Date.now(), t.zona), d), j = jadwalSalat(h, t.lat, t.lon, t.zona, o); if (!j) break; for (const w of o.ingat) { const k = `salat-${h}-${w}`; if (await ingatkan(k, o.sebelum ? `${NAMA_SALAT[w]} ${o.sebelum} menit lagi` : `Waktu ${NAMA_SALAT[w]}`, `${jamZona(j[w], t.zona)} ${namaZona(t.zona)}, ${t.nama}`, new Date(j[w] - o.sebelum * 6e4))) baru.push(k) } }
  setVal('salat-ingat', baru)
}).catch(() => {}))

export default function Salat() {
  const [t] = useTempat(), [os, setO] = useStored<Partial<OpsiS>>('salat', {}), o = { ...OPSI_AWAL, ...os }, [tab, setTab] = useState<'waktu' | 'kiblat'>('waktu'), [atur, setAtur] = useState(false), [geserHari, setGeser] = useState(0), [jadi, setJadi] = useState<Berkas[]>([]), [, tik] = useState(0), k = useKerja(), kini = Date.now(), hariIni = hariZona(kini, t.zona), hari = geser(hariIni, geserHari)
  useEffect(() => { const id = setInterval(() => tik(x => x + 1), 1000); return () => clearInterval(id) }, [])
  const kunci = JSON.stringify([os, t]); useEffect(() => { const id = setTimeout(jadwalkanSalat, 600); return () => clearTimeout(id) }, [kunci])
  const j = useMemo(() => jadwalSalat(hari, t.lat, t.lon, t.zona, o), [hari, kunci]), b = waktuBerikut(t, o, kini) // eslint-disable-line
  const sebulan = () => k.jalan('Menyusun jadwal', async () => {
    const awal = hari.slice(0, 7) + '-01', n = Number(geser(tambahBulan(awal, 1), -1).slice(8)), nm = tgl(awal, { month: 'long', year: 'numeric' }), p = await Penulis.buat(false, 46), W = (p.lebar - 66) / 8; kepala(p, `Waktu salat ${nm}`, [['Tempat', `${t.nama} (${num(t.lat, 3)}, ${num(t.lon, 3)})`], ['Waktu', namaZona(t.zona)], ['Kriteria', `Subuh ${num(o.subuh, 1)}°, Isya ${num(o.isya, 1)}°, ditambah ihtiyat 2 sampai 3 menit`]])
    const baris = (v: string[], bd = false) => { const y = p.y; v.forEach((s, i) => { p.y = y; p.teks(s, { size: 9.5, f: bd ? p.bold : p.reg, x: p.m + (i ? 66 + (i - 1) * W : 0), w: i ? W : 66, lh: 1.2 }) }); p.y -= 2; p.garis(.3, .87); p.y -= 3 }
    baris(['Tanggal', ...URUT_SALAT.map(w => NAMA_SALAT[w])], true); for (let i = 0; i < n; i++) { const h = geser(awal, i), s = jadwalSalat(h, t.lat, t.lon, t.zona, o); if (s) baris([tgl(h, { weekday: 'short', day: 'numeric' }), ...URUT_SALAT.map(w => jamZona(s[w], t.zona))]) }
    p.y -= 8; p.teks('Dihitung sendiri oleh aplikasi Laci, bukan jadwal terbitan Kementerian Agama. Bisa berbeda sekitar 1 menit.', { size: 9 }); nomori(p); setJadi([{ name: `Waktu salat ${t.nama} ${hari.slice(0, 7)}.pdf`, blob: await jadiPdf(p.d) }])
  })
  const kalender = () => { const ev = []; for (let d = 0; d < 30; d++) { const h = geser(hariIni, d), s = jadwalSalat(h, t.lat, t.lon, t.zona, o); if (s) for (const w of LIMA) ev.push({ uid: `salat-${h}-${w}`, judul: NAMA_SALAT[w], tgl: h, jam: jamZona(s[w], t.zona).replace('.', ':') }) } setJadi([{ name: 'salat-30-hari.ics', blob: ics(ev) }]) }
  return <><div className="aksi"><PilihTempat /></div><Pilih berjudul label="Bagian" value={tab} on={setTab} opsi={[['waktu', 'Waktu salat'], ['kiblat', 'Arah kiblat']]} />
    {tab === 'waktu' ? <>{b && !geserHari && <div className="kotak" style={{ textAlign: 'center' }}><p>{NAMA_SALAT[b.w]} pukul <b>{jamZona(b.t, t.zona)}</b></p><div className="nilai-besar" style={{ fontSize: 58 }}>{durasi((b.t - kini) / 1000)}</div></div>}
      <div className="kotak"><div className="baris-ket" style={{ alignItems: 'center' }}><Btn kecil onClick={() => setGeser(x => x - 1)}>Kemarin</Btn><b style={{ textAlign: 'center' }}>{geserHari ? tgl(hari, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Hari ini'}</b><Btn kecil onClick={() => setGeser(x => x + 1)}>Besok</Btn></div>{j ? <div className="rinci besar-teks" data-testid="jadwal">{URUT_SALAT.map(w => <div key={w} className={b?.w === w && !geserHari ? 'tebal' : ''} style={LIMA.includes(w) ? undefined : { opacity: .75 }}><span>{NAMA_SALAT[w]}</span><b>{jamZona(j[w], t.zona)}</b></div>)}</div> : <Catatan awas>Di lintang ini waktunya tidak bisa dihitung untuk tanggal tersebut.</Catatan>}</div>
      <div className="kotak">{bisaIngatkan ? <><h2>Ingatkan</h2>{LIMA.map(w => <Saklar key={w} label={NAMA_SALAT[w]} value={o.ingat.includes(w)} on={v => setO({ ...o, ingat: v ? [...o.ingat, w] : o.ingat.filter(x => x !== w) })} />)}{o.ingat.length > 0 && <><Kolom baris label="Lebih awal"><Langkah label="Lebih awal" value={o.sebelum} on={sebelum => setO({ ...o, sebelum })} step={5} max={30} akhiran=" mnt" /></Kolom><p className="redup kecil-teks">Notifikasinya bisa terlambat beberapa menit kalau HP sedang hemat daya. Buka Laci minimal sekali dalam 5 hari supaya jadwalnya diperbarui.</p></>}</> : <Btn ikon={BellRinging} onClick={kalender}>Masukkan 30 hari ke kalender</Btn>}{k.bar ?? <Btn ikon={CalendarBlank} onClick={sebulan}>Jadwal sebulan (PDF)</Btn>}<Btn ikon={GearSix} onClick={() => setAtur(true)}>Kriteria dan koreksi</Btn></div><Hasil files={jadi} dari="salat" />
      <Catatan>Dihitung dengan kriteria Kementerian Agama, tetapi bukan jadwal resminya. Bisa berbeda sekitar 1 menit.{t.gps && t.zona !== -new Date().getTimezoneOffset() / 60 && ' Zona waktu HP sudah berubah; ketuk tempat untuk memperbarui.'}</Catatan></> : <Kiblat />}
    <Lembar buka={atur} tutup={() => setAtur(false)} judul="Kriteria dan koreksi"><Pilih label="Sudut Subuh" value={o.subuh} on={subuh => setO({ ...o, subuh })} opsi={[[20, '20° (Kemenag, NU)'], [18, '18° (Muhammadiyah)']]} /><Pilih label="Asar" value={o.bayangan} on={bayangan => setO({ ...o, bayangan })} opsi={[[1, 'Syafii'], [2, 'Hanafi']]} /><h2>Koreksi menit</h2><p className="redup">Samakan dengan jadwal masjid di dekatmu kalau ada selisih.</p>{LIMA.map(w => <Kolom key={w} baris label={NAMA_SALAT[w]}><Langkah label={NAMA_SALAT[w]} value={o.koreksi[w] ?? 0} on={n => setO({ ...o, koreksi: { ...o.koreksi, [w]: n } })} min={-15} max={15} akhiran=" m" /></Kolom>)}<Btn jenis="utama" onClick={() => setAtur(false)}>Selesai</Btn></Lembar></>
}
function Kiblat() {
  const [t] = useTempat(), [izin, setIzin] = useState(!perluIzinGerak), [cara, setCara] = useState<'kompas' | 'surya'>('kompas'), k = useKompas(izin && cara === 'kompas'), q = kiblat(t), arah = k ? (k.arah + deklinasi(t) + 360) % 360 : 0, beda = ((q - arah + 540) % 360) - 180, pas = !!k && Math.abs(beda) < 3
  useEffect(() => { if (pas) getar(true) }, [pas])
  const m = matahari(Date.now(), t.lat, t.lon), rel = ((q - m.arah + 540) % 360) - 180, siang = m.tinggi > 5 && m.tinggi < 75
  return <><div className="kotak"><Pilih berjudul label="Cara" value={cara} on={setCara} opsi={[['kompas', 'Kompas'], ['surya', 'Arah matahari']]} />
      {cara === 'kompas' ? !izin ? <Btn jenis="utama" ikon={Compass} onClick={async () => { if (await izinGerak()) setIzin(true); else kabar('Sensor gerak tidak diizinkan.', true) }}>Nyalakan kompas</Btn> : k === false ? <Catatan awas>HP ini tidak punya sensor kompas. Pakai cara Arah matahari, atau cocokkan sudut {num(q, 1)}° dari utara dengan kompas biasa.</Catatan>
        : <><Mawar putar={arah}><g transform={`rotate(${q})`}><path d="M0 0V-84" stroke="var(--c)" strokeWidth={8} strokeLinecap="round" /><rect x={-13} y={-104} width={26} height={26} rx={3} fill="var(--tinta)" /><rect x={-13} y={-98} width={26} height={5} fill="#f4bb24" /></g><circle r={7} fill="var(--tinta)" /></Mawar><p data-testid="kiblat" data-beda={Math.round(beda)} style={{ textAlign: 'center', fontWeight: 650, fontSize: 19, color: pas ? 'var(--baik)' : undefined }}>{!k ? 'Menunggu kompas' : pas ? 'Menghadap kiblat' : `Putar ${num(Math.abs(beda))}° ke ${beda > 0 ? 'kanan' : 'kiri'}`}</p></>
        : siang ? <><svg viewBox="-150 -150 300 300" style={{ width: 'min(100%, 280px)', justifySelf: 'center' }} aria-hidden><circle r={146} fill="var(--isian)" /><path d="M0 0V-100" stroke="#f4bb24" strokeWidth={10} strokeLinecap="round" /><circle cy={-116} r={20} fill="#f4bb24" stroke="var(--tinta)" strokeWidth={2} /><g transform={`rotate(${rel})`}><path d="M0 0V-84" stroke="var(--c)" strokeWidth={8} strokeLinecap="round" /><rect x={-13} y={-104} width={26} height={26} rx={3} fill="var(--tinta)" /></g><circle r={7} fill="var(--tinta)" /></svg><p style={{ textAlign: 'center', fontWeight: 650, fontSize: 19 }}>Hadap matahari, lalu putar badan {num(Math.abs(rel))}° ke {rel > 0 ? 'kanan' : 'kiri'}</p><Catatan awas>Jangan menatap matahari langsung. Lihat bayanganmu: matahari tepat di arah berlawanan dari bayangan.</Catatan></> : <Catatan>{m.tinggi <= 5 ? 'Matahari sedang terbenam atau terlalu rendah.' : 'Matahari terlalu tinggi, bayangannya terlalu pendek untuk dijadikan patokan.'} Coba antara pukul 8 sampai 10 atau 14 sampai 16.</Catatan>}</div>
    <div className="kotak"><div className="rinci"><div><span>Arah kiblat dari utara sejati</span><b data-testid="derajat-kiblat">{num(q, 1)}°</b></div><div><span>Jarak ke Ka'bah</span><b>{num(jarak(t, KABAH) / 1000)} km</b></div></div></div>{cara === 'kompas' && <Catatan>Jauhkan dari besi, magnet casing, dan mobil. Kompas HP bisa meleset 5 sampai 15 derajat; gerakkan HP membentuk angka delapan dulu. Untuk memastikan, bandingkan dengan cara Arah matahari.</Catatan>}</>
}
