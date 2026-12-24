import { useEffect, useRef, useState } from 'react'
import { ALAT } from './catalog'
import { Angka2, Btn, Catatan, Hasil, Pilih, useKerja } from './ui/kit'
import { exportAll, importAll, tersimpan, useStored } from './lib/store'
import { terapkanTema, type Tema } from './lib/tema'
import { buka, fromB64, kunci, saltBaru, turunkan, type Sandi } from './lib/crypto'
import { native, type Berkas } from './lib/files'
import { bytes, tgl, ymd } from './lib/format'
import { kabar, mintaTeks, tanya } from './ui/dialog'
import { kunciSekarang } from './ui/gerbang'
import { pergi } from './lib/router'

/** Harga dari docs/RISET.md (dicek Desember 2026), dalam dolar per tahun. */
const HARGA: [string, string, string][] = [['CamScanner Premium', '$49,99', 'pindai'], ['iLovePDF Premium', '$60', 'kompres-pdf'], ['remove.bg Lite', '±$108', 'hapus-latar'], ['YNAB', '$109', 'keuangan'], ['Splitwise Pro', '±$40', 'patungan'], ['Invoice Simple Premium', '±$264', 'invoice'], ['Habitify Pro', '$49,99', 'kebiasaan'], ['1Password', '$47,88', 'brankas'], ['QR Code Generator Pro', '±$133', 'buat-qr']]
export function Atur() {
  const [tema, setTema] = useStored<Tema>('tema', 'ikut'), [cad, setCad] = useStored<string | null>('cadangan-terakhir', null), [jadi, setJadi] = useState<Berkas[]>([]), [pakai, setPakai] = useState(0), [mesin, setMesin] = useState<{ d: number; t: number } | null>(null), [siap, setSiap] = useStored('mesin-siap', false), k = useKerja(), inp = useRef<HTMLInputElement>(null)
  useEffect(() => { navigator.storage?.estimate?.().then(e => setPakai(e.usage ?? 0)) }, [mesin])
  const cadang = async () => {
    const s = await mintaTeks({ judul: 'Kata sandi cadangan', isi: 'Cadangan dikunci dengan kata sandi ini. Minimal 6 karakter, dan jangan sampai lupa.', rahasia: true, ya: 'Buat cadangan' }); if (s === null) return; if (s.length < 6) return kabar('Minimal 6 karakter.', true)
    k.jalan('Mengunci cadangan', async () => { const salt = saltBaru(), key = await turunkan(s, salt); setJadi([{ name: `laci-cadangan-${ymd()}.laci`, blob: new Blob([JSON.stringify({ laci: 1, dibuat: ymd(), isi: await kunci(exportAll(), key, salt) })], { type: 'application/octet-stream' }) }]); setCad(ymd()) })
  }
  const pulih = async (f: File) => {
    let d: { laci: number; dibuat: string; isi: Sandi }; try { d = JSON.parse(await f.text()); if (d.laci !== 1 || !d.isi?.ct) throw 0 } catch { return kabar('Ini bukan berkas cadangan Laci.', true) }
    const s = await mintaTeks({ judul: 'Kata sandi cadangan', isi: `Dibuat ${tgl(d.dibuat)}.`, rahasia: true, ya: 'Buka' }); if (s === null) return
    k.jalan('Membuka cadangan', async () => { let isi: Record<string, unknown>; try { isi = await buka(d.isi, await turunkan(s, fromB64(d.isi.salt), d.isi.iter)) } catch { throw new Error('Kata sandi salah atau berkasnya rusak.') } if (!(await tanya({ judul: 'Ganti semua data?', isi: `Data di perangkat ini diganti dengan cadangan ${tgl(d.dibuat)}.`, ya: 'Ganti', bahaya: true }))) return; kunciSekarang(); await importAll(isi); terapkanTema((isi.tema as Tema) ?? 'ikut'); kabar('Data dipulihkan') })
  }
  const unduhMesin = async () => { const r = await navigator.serviceWorker?.getRegistration(); if (!r?.active) return kabar('Buka ulang aplikasi ini sekali, lalu coba lagi.', true); const c = new MessageChannel(); setMesin({ d: 0, t: 1 }); c.port1.onmessage = e => { if (e.data.error) { setMesin(null); return kabar('Unduhan terputus. Coba lagi, yang sudah selesai tidak diulang.', true) } setMesin({ d: e.data.done, t: e.data.total }); if (e.data.done === e.data.total) { setSiap(true); setMesin(null); kabar('Semua alat siap tanpa internet') } }; r.active.postMessage('engines', [c.port2]) }
  return <main className="rumah" style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}><header style={{ margin: 0 }}><h1>Data & info</h1></header>
    {!tersimpan && <Catatan awas>Browser ini tidak mengizinkan penyimpanan. Catatanmu akan hilang saat halaman ditutup.</Catatan>}
    <div className="kotak"><h2>Cadangan</h2><p className="redup">Datamu hanya ada di perangkat ini. Kalau HP hilang atau aplikasi dihapus, cuma cadangan yang bisa mengembalikannya. {cad ? `Terakhir dicadangkan ${tgl(cad)}.` : 'Belum pernah dicadangkan.'}</p>{k.bar ?? <div className="aksi"><Btn jenis="utama" onClick={cadang}>Buat cadangan</Btn><Btn onClick={() => inp.current?.click()}>Pulihkan</Btn></div>}<input ref={inp} type="file" hidden data-testid="pulihkan" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) pulih(f) }} /></div><Hasil files={jadi} info="Simpan di luar HP ini: Google Drive, email ke diri sendiri, atau laptop." />
    <div className="kotak"><h2>Tampilan</h2><Pilih label="Tema" value={tema} on={t => { setTema(t); terapkanTema(t) }} opsi={[['ikut', 'Ikut HP'], ['terang', 'Terang'], ['gelap', 'Gelap']]} /></div>
    {!native && <div className="kotak"><h2>Tanpa internet</h2><p className="redup">{siap ? 'Semua mesin sudah terunduh. Seluruh alat jalan dalam mode pesawat.' : 'Beberapa alat (hapus latar, foto ke teks, pindai QR) mengambil mesinnya saat pertama dipakai. Unduh sekarang supaya semuanya siap, sekitar 32 MB.'}</p>{mesin ? <div className="kerja" style={{ padding: 0 }}><span>Mengunduh mesin<b>{Math.round((mesin.d / mesin.t) * 100)}%</b></span><i style={{ '--p': `${(mesin.d / mesin.t) * 100}%` } as React.CSSProperties} /></div> : !siap && <Btn onClick={unduhMesin}>Siapkan semua</Btn>}</div>}
    <div className="kotak"><h2>Kalau berlangganan satu per satu</h2><p className="redup">Harga pengganti per tahun, dicek Desember 2026. Harga di tokomu bisa berbeda.</p><div className="rinci">{HARGA.map(([n, h, id]) => <div key={n}><button type="button" style={{ padding: 0, textDecoration: 'underline', textUnderlineOffset: 3, textAlign: 'left' }} onClick={() => pergi('alat/' + id)}>{n}</button><span>{h}</span></div>)}<div className="tebal"><span>Sembilan aplikasi</span><span>±$860 setahun</span></div></div></div>
    <div className="kotak"><h2>Privasi</h2><p>Laci tidak punya server, akun, iklan, atau pelacak. Foto, dokumen, dan catatanmu tidak pernah dikirim ke mana pun.</p>{pakai > 0 && <Angka2 data={[['Memakai penyimpanan', bytes(pakai)], ['Jumlah alat', ALAT.length]]} />}<Btn onClick={async () => { if (await tanya({ judul: 'Hapus semua data?', isi: 'Catatan, brankas, dan pengaturan di perangkat ini hilang selamanya. Buat cadangan dulu kalau ragu.', ya: 'Hapus semuanya', bahaya: true })) { kunciSekarang(); await importAll({}); terapkanTema('ikut'); kabar('Semua data dihapus') } }}>Hapus semua data</Btn></div>
  </main>
}
