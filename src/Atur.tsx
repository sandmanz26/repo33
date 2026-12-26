import { useEffect, useRef, useState } from 'react'
import { alatTampil, cariAlat, kerjaTampil } from './catalog'
import { Angka2, Btn, Catatan, Hasil, Pilih, Saklar, useKerja } from './ui/kit'
import { importAll, tersimpan, useStored } from './lib/store'
import { terapkanTema, type Tema } from './lib/tema'
import { bacaKepala, buatCadangan, bukaCadangan, kosongkanMedia } from './lib/media'
import { native, type Berkas } from './lib/files'
import { bytes, num, tgl, ymd } from './lib/format'
import { kabar, mintaTeks, tanya } from './ui/dialog'
import { kunciSekarang, lepasBio } from './ui/gerbang'
import { pergi } from './lib/router'

/** Harga dari docs/RISET.md (dicek Desember 2026), dalam dolar per tahun. */
const HARGA: [string, string, string][] = [['CamScanner Premium', '$49,99', 'pindai'], ['iLovePDF Premium', '$60', 'kompres-pdf'], ['remove.bg Lite', '±$108', 'hapus-latar'], ['YNAB', '$109', 'keuangan'], ['Splitwise Pro', '±$40', 'patungan'], ['Invoice Simple Premium', '±$264', 'invoice'], ['Habitify Pro', '$49,99', 'kebiasaan'], ['1Password', '$47,88', 'brankas'], ['QR Code Generator Pro', '±$133', 'buat-qr'], ['Timemark', '±$60', 'bukti'], ['SafetyCulture', '±$288', 'ceklis'], ['Sortly', '±$588', 'stok'], ['Muslim Pro Premium', '$34,99', 'salat'], ['Decibel X Pro', '$59,99', 'bising']]
export function Atur() {
  const [tema, setTema] = useStored<Tema>('tema', 'ikut'), [cad, setCad] = useStored<string | null>('cadangan-terakhir', null), [jadi, setJadi] = useState<Berkas[]>([]), [pakai, setPakai] = useState(0), [mesin, setMesin] = useState<{ d: number; t: number } | null>(null), [siap, setSiap] = useStored('mesin-siap', false), [, setKerja] = useStored<boolean | null>('alat-kerja', null), harga = HARGA.filter(x => kerjaTampil() || cariAlat(x[2])!.kat !== 'kerja'), k = useKerja(), inp = useRef<HTMLInputElement>(null)
  useEffect(() => { navigator.storage?.estimate?.().then(e => setPakai(e.usage ?? 0)) }, [mesin])
  const cadang = async () => {
    const s = await mintaTeks({ judul: 'Kata sandi cadangan', isi: 'Cadangan dikunci dengan kata sandi ini. Minimal 6 karakter, dan jangan sampai lupa.', rahasia: true, ya: 'Buat cadangan' }); if (s === null) return; if (s.length < 6) return kabar('Minimal 6 karakter.', true)
    k.jalan('Mengunci cadangan', async maju => { setJadi([{ name: `laci-cadangan-${ymd()}.laci`, blob: await buatCadangan(s, ymd(), maju) }]); setCad(ymd()) })
  }
  const pulih = async (f: File) => {
    let d: { dibuat: string }; try { d = (await bacaKepala(f)).kepala } catch (e) { return kabar((e as Error).message, true) }
    const s = await mintaTeks({ judul: 'Kata sandi cadangan', isi: `Dibuat ${tgl(d.dibuat)}.`, rahasia: true, ya: 'Buka' }); if (s === null) return
    k.jalan('Membuka cadangan', async maju => { const c = await bukaCadangan(f, s), isi = c.isi; if (!(await tanya({ judul: 'Ganti semua data?', isi: `Data di perangkat ini diganti dengan cadangan ${tgl(d.dibuat)}${c.foto ? `, termasuk ${c.foto} foto dan rekaman` : ''}.`, ya: 'Ganti', bahaya: true }))) return; kunciSekarang(); await c.pulihkan(maju); terapkanTema((isi.tema as Tema) ?? 'ikut'); kabar('Data dipulihkan') })
  }
  const unduhMesin = async () => { const r = await navigator.serviceWorker?.getRegistration(); if (!r?.active) return kabar('Buka ulang aplikasi ini sekali, lalu coba lagi.', true); const c = new MessageChannel(); setMesin({ d: 0, t: 1 }); c.port1.onmessage = e => { if (e.data.error) { setMesin(null); return kabar('Unduhan terputus. Coba lagi, yang sudah selesai tidak diulang.', true) } setMesin({ d: e.data.done, t: e.data.total }); if (e.data.done === e.data.total) { setSiap(true); setMesin(null); kabar('Semua alat siap tanpa internet') } }; r.active.postMessage('engines', [c.port2]) }
  return <main className="rumah" style={{ display: 'grid', gap: 14, gridTemplateColumns: 'minmax(0, 1fr)' }}><header style={{ margin: 0 }}><h1>Data & info</h1></header>
    {!tersimpan && <Catatan awas>Browser ini tidak mengizinkan penyimpanan. Catatanmu akan hilang saat halaman ditutup.</Catatan>}
    <div className="kotak"><h2>Cadangan</h2><p className="redup">Datamu hanya ada di perangkat ini. Kalau HP hilang atau aplikasi dihapus, cuma cadangan yang bisa mengembalikannya. {cad ? `Terakhir dicadangkan ${tgl(cad)}.` : 'Belum pernah dicadangkan.'}</p>{k.bar ?? <div className="aksi"><Btn jenis="utama" onClick={cadang}>Buat cadangan</Btn><Btn onClick={() => inp.current?.click()}>Pulihkan</Btn></div>}<input ref={inp} type="file" hidden data-testid="pulihkan" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) pulih(f) }} /></div><Hasil files={jadi} info="Simpan di luar HP ini: Google Drive, email ke diri sendiri, atau laptop." />
    <div className="kotak"><h2>Tampilan</h2><Pilih label="Tema" value={tema} on={t => { setTema(t); terapkanTema(t) }} opsi={[['ikut', 'Ikut HP'], ['terang', 'Terang'], ['gelap', 'Gelap']]} /><Saklar label="Tampilkan alat kerja" hint="Kasir, stok, jam kerja, ceklis, kunjungan, struk kantor, dan catatan km." value={kerjaTampil()} on={v => setKerja(v)} /></div>
    {!native && <div className="kotak"><h2>Tanpa internet</h2><p className="redup">{siap ? 'Semua mesin sudah terunduh. Seluruh alat jalan dalam mode pesawat.' : 'Beberapa alat (hapus latar, foto ke teks, pindai QR) mengambil mesinnya saat pertama dipakai. Unduh sekarang supaya semuanya siap, sekitar 32 MB.'}</p>{mesin ? <div className="kerja" style={{ padding: 0 }}><span>Mengunduh mesin<b>{Math.round((mesin.d / mesin.t) * 100)}%</b></span><i style={{ '--p': `${(mesin.d / mesin.t) * 100}%` } as React.CSSProperties} /></div> : !siap && <Btn onClick={unduhMesin}>Siapkan semua</Btn>}</div>}
    <div className="kotak"><h2>Kalau berlangganan satu per satu</h2><p className="redup">Harga pengganti per tahun, dicek Desember 2026. Yang ditagih bulanan dikalikan 12. Harga di tokomu bisa berbeda.</p><div className="rinci">{harga.map(([n, h, id]) => <div key={n}><button type="button" style={{ padding: 0, textDecoration: 'underline', textUnderlineOffset: 3, textAlign: 'left' }} onClick={() => pergi('alat/' + id)}>{n}</button><span>{h}</span></div>)}<div className="tebal"><span>{harga.length} aplikasi</span><span>±${num(Math.round(harga.reduce((a, x) => a + Number(x[1].replace(/[^\d,]/g, '').replace(',', '.')), 0) / 10) * 10)} setahun</span></div></div></div>
    <div className="kotak"><h2>Privasi</h2><p>Laci tidak punya server, akun, iklan, atau pelacak. Foto, dokumen, dan catatanmu tidak pernah dikirim ke mana pun.</p>{pakai > 0 && <Angka2 data={[['Memakai penyimpanan', bytes(pakai)], ['Jumlah alat', alatTampil().length]]} />}<Btn onClick={async () => { if (await tanya({ judul: 'Hapus semua data?', isi: 'Catatan, brankas, dan pengaturan di perangkat ini hilang selamanya. Buat cadangan dulu kalau ragu.', ya: 'Hapus semuanya', bahaya: true })) { kunciSekarang(); await lepasBio(); await importAll({}); await kosongkanMedia(); terapkanTema('ikut'); kabar('Semua data dihapus') } }}>Hapus semua data</Btn></div>
  </main>
}
