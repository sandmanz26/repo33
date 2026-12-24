import { useState } from 'react'
import { Copy } from '@phosphor-icons/react'
import { Area, Btn, Catatan, Hasil, Kolom, Teks, Uang, useKerja } from '../ui/kit'
import { catatanHilang, Penulis, jadiPdf } from '../lib/pdf'
import { useStored } from '../lib/store'
import { dari, rp, terbilang, tgl, ymd } from '../lib/format'
import type { Berkas } from '../lib/files'
import { kabar, tanya } from '../ui/dialog'

type Isian = Record<string, string>
/** kunci, label, contoh atau jenis isian, boleh kosong */
type Kol = [string, string, ('date' | 'uang' | (string & {}))?, boolean?]
interface Pola { nama: string; berkas: string; judul?: string; isian: Kol[]; perihal?: string; meterai?: boolean; duaTtd?: [string, string]; saksi?: boolean; isi: (d: Isian) => string; tujuan?: boolean }
const hr = (s?: string) => (s ? dari(s).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '…')
const v = (d: Isian, k: string) => d[k]?.trim() || '…'
const uang = (s?: string) => (Number(s) ? `${rp(Number(s))} (${terbilang(Number(s))} rupiah)` : '…')
const diri = (d: Isian) => `Nama: ${v(d, 'nama')}\n${d.lahir ? `Lahir: ${d.lahir}\n` : ''}${d.nik ? `NIK: ${d.nik}\n` : ''}Alamat: ${v(d, 'alamat')}${d.telp ? `\nTelepon: ${d.telp}` : ''}`
/** Orang yang baru lulus sering menulis "belum ada"; kalimatnya disesuaikan, bukan ditempel mentah. */
const pengalaman = (d: Isian) => (/^(belum|tidak|tanpa|fresh|baru lulus|-)/i.test(d.pengalaman?.trim() ?? '') ? 'Walaupun belum memiliki pengalaman kerja, saya terbiasa belajar cepat, teliti, dan siap bekerja sungguh-sungguh pada posisi ini.' : `Saya memiliki pengalaman ${v(d, 'pengalaman')}. Saya yakin bekal tersebut dapat saya gunakan untuk memberi hasil nyata pada posisi ini.`)
const LAHIR: Kol = ['lahir', 'Tempat, tanggal lahir', 'Sleman, 4 Mei 2002', true]
export const POLA: Record<string, Pola> = {
  lamaran: { nama: 'Lamaran kerja', berkas: 'Surat lamaran kerja', tujuan: true, perihal: 'Lamaran pekerjaan', isian: [LAHIR, ['posisi', 'Posisi yang dilamar'], ['info', 'Tahu lowongan dari', 'situs perusahaan'], ['pendidikan', 'Pendidikan terakhir', 'S1 Akuntansi Universitas …'], ['pengalaman', 'Pengalaman', 'dua tahun mengelola pembukuan toko, atau tulis “belum ada”'], ['lampiran', 'Lampiran', 'CV, ijazah, transkrip nilai, KTP']],
    isi: d => `Dengan hormat,\n\nBerdasarkan informasi lowongan yang saya peroleh dari ${v(d, 'info')}, saya bermaksud melamar pekerjaan sebagai ${v(d, 'posisi')} di perusahaan yang Bapak/Ibu pimpin.\n\n${diri(d)}\nPendidikan: ${v(d, 'pendidikan')}\n\n${pengalaman(d)}\n\nSebagai bahan pertimbangan, bersama surat ini saya lampirkan ${v(d, 'lampiran')}.\n\nBesar harapan saya untuk diberi kesempatan wawancara. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.` },
  izin: { nama: 'Izin tidak masuk', berkas: 'Surat izin', tujuan: true, perihal: 'Permohonan izin tidak masuk', isian: [['peran', 'Kelas, jabatan, atau bagian', 'Staf Gudang'], ['alasan', 'Alasan', 'sakit dan perlu beristirahat sesuai anjuran dokter'], ['mulai', 'Mulai tanggal', 'date'], ['sampai', 'Sampai tanggal', 'date', true]],
    isi: d => `Dengan hormat,\n\nSaya yang bertanda tangan di bawah ini:\n\n${diri(d)}\nJabatan/Kelas: ${v(d, 'peran')}\n\nmemberitahukan bahwa saya tidak dapat hadir pada ${hr(d.mulai)}${d.sampai && d.sampai !== d.mulai ? ` sampai dengan ${hr(d.sampai)}` : ''} karena ${v(d, 'alasan')}.\n\nDemikian surat ini saya sampaikan. Atas izin dan pengertian Bapak/Ibu, saya ucapkan terima kasih.` },
  resign: { nama: 'Pengunduran diri', berkas: 'Surat pengunduran diri', tujuan: true, perihal: 'Pengunduran diri', isian: [['jabatan', 'Jabatan'], ['akhir', 'Hari kerja terakhir', 'date'], ['alasan', 'Alasan', 'melanjutkan pendidikan', true]],
    isi: d => `Dengan hormat,\n\nMelalui surat ini, saya ${v(d, 'nama')}, dengan jabatan ${v(d, 'jabatan')}, mengajukan pengunduran diri. Hari kerja terakhir saya adalah ${hr(d.akhir)}.\n\n${d.alasan ? `Keputusan ini saya ambil karena ${d.alasan}. ` : ''}Saya berterima kasih atas kesempatan, bimbingan, dan kerja sama selama saya bekerja di perusahaan ini.\n\nSaya siap membantu serah terima pekerjaan hingga hari terakhir saya. Mohon maaf atas segala kekurangan selama saya bertugas, dan semoga perusahaan terus maju.` },
  kuasa: { nama: 'Surat kuasa', berkas: 'Surat kuasa', judul: 'SURAT KUASA', meterai: true, duaTtd: ['Penerima kuasa', 'Pemberi kuasa'], isian: [['nik', 'NIK kamu'], ['namaB', 'Nama penerima kuasa'], ['nikB', 'NIK penerima kuasa'], ['alamatB', 'Alamat penerima kuasa'], ['untuk', 'Dikuasakan untuk', 'mengambil BPKB kendaraan nomor polisi B 1234 ABC di kantor …']],
    isi: d => `Saya yang bertanda tangan di bawah ini:\n\n${diri(d)}\n\nselanjutnya disebut Pemberi Kuasa, dengan ini memberikan kuasa kepada:\n\nNama: ${v(d, 'namaB')}\nNIK: ${v(d, 'nikB')}\nAlamat: ${v(d, 'alamatB')}\n\nselanjutnya disebut Penerima Kuasa.\n\nKHUSUS\n\nUntuk dan atas nama Pemberi Kuasa: ${v(d, 'untuk')}.\n\nSurat kuasa ini berlaku sejak ditandatangani sampai urusan tersebut selesai, dan tidak dapat dialihkan kepada pihak lain.\n\nDemikian surat kuasa ini dibuat dengan sebenarnya untuk digunakan sebagaimana mestinya.` },
  pernyataan: { nama: 'Pernyataan', berkas: 'Surat pernyataan', judul: 'SURAT PERNYATAAN', meterai: true, isian: [LAHIR, ['nik', 'NIK'], ['nyata', 'Menyatakan bahwa saya', 'belum pernah menikah dan tidak terikat kontrak kerja dengan pihak lain']],
    isi: d => `Saya yang bertanda tangan di bawah ini:\n\n${diri(d)}\n\ndengan ini menyatakan dengan sebenarnya bahwa saya ${v(d, 'nyata')}.\n\nDemikian surat pernyataan ini saya buat dalam keadaan sadar dan tanpa paksaan dari pihak mana pun. Apabila di kemudian hari pernyataan ini tidak benar, saya bersedia menerima akibat sesuai ketentuan yang berlaku.` },
  utang: { nama: 'Perjanjian utang', berkas: 'Perjanjian utang piutang', judul: 'SURAT PERJANJIAN UTANG PIUTANG', meterai: true, saksi: true, duaTtd: ['Pihak Pertama (pemberi pinjaman)', 'Pihak Kedua (peminjam)'], isian: [['nik', 'NIK kamu (pemberi pinjaman)'], ['namaB', 'Nama peminjam'], ['nikB', 'NIK peminjam'], ['alamatB', 'Alamat peminjam'], ['jumlah', 'Jumlah pinjaman', 'uang'], ['cara', 'Dikembalikan dengan cara', 'dicicil Rp500.000 per bulan selama 10 bulan melalui transfer bank'], ['tempo', 'Lunas paling lambat', 'date'], ['saksi1', 'Nama saksi pertama', '', true], ['saksi2', 'Nama saksi kedua', '', true]],
    isi: d => `Pada hari ini, ${hr(ymd())}, yang bertanda tangan di bawah ini:\n\n${diri(d)}\nselanjutnya disebut Pihak Pertama.\n\nNama: ${v(d, 'namaB')}\nNIK: ${v(d, 'nikB')}\nAlamat: ${v(d, 'alamatB')}\nselanjutnya disebut Pihak Kedua.\n\nKedua pihak sepakat atas hal berikut:\n\n1. Pihak Kedua mengaku telah menerima pinjaman uang dari Pihak Pertama sebesar ${uang(d.jumlah)}.\n2. Pihak Kedua mengembalikan pinjaman tersebut dengan cara ${v(d, 'cara')}.\n3. Pinjaman harus lunas paling lambat ${hr(d.tempo)}.\n4. Apabila terjadi perselisihan, kedua pihak sepakat menyelesaikannya secara musyawarah terlebih dahulu.\n\nPerjanjian ini dibuat rangkap dua, masing-masing bermeterai cukup dan berkekuatan hukum yang sama.` },
}
/** Hanya identitas yang dipakai bersama. Alasan sakit di surat izin tidak boleh muncul di surat pengunduran diri. */
const BERSAMA = new Set(['nama', 'alamat', 'telp', 'kota', 'nik', 'lahir'])
export const dataSurat = (jns: string, semua: Isian): Isian => Object.fromEntries(Object.entries(semua).flatMap(([k, x]) => { const [a, b] = k.split('.'); return b ? (a === jns ? [[b, x]] : []) : BERSAMA.has(k) ? [[k, x]] : [] }))

export default function Surat() {
  const [jns, setJns] = useStored('surat-jenis', 'lamaran'), [semua, setSemua] = useStored<Isian>('surat-data', {}), [sunting, setSunting] = useStored<Record<string, { teks: string; dasar: string }>>('surat-sunting', {}), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const p = POLA[jns] ?? POLA.lamaran, d = dataSurat(jns, semua), asli = p.isi(d), u = sunting[jns], isi = u?.teks ?? asli
  const set = (key: string, val: string) => { setSemua(o => ({ ...o, [BERSAMA.has(key) ? key : `${jns}.${key}`]: val })); setJadi([]) }
  const lepas = () => { setSunting(({ [jns]: _, ...o }) => o); setJadi([]); kabar('Isi surat mengikuti data lagi') }
  const wajib: Kol[] = [['nama', 'Nama'], ['alamat', 'Alamat'], ['kota', 'Kota surat'], ...(p.tujuan ? [['kepada', 'Kepada'] as Kol] : []), ...p.isian]
  const kurang = wajib.filter(([key, , , boleh]) => !boleh && !d[key]?.trim() && !(key === 'alamat' && jns === 'resign') && !(u && !['kota', 'kepada', 'nama', 'namaB'].includes(key))).map(x => x[1])
  const salah = [...[['nik', 'NIK kamu'], ['nikB', 'NIK pihak kedua']].filter(([key]) => p.isian.some(x => x[0] === key) && d[key] && d[key].replace(/\D/g, '').length !== 16).map(([, l]) => `${l} seharusnya 16 angka.`), d.tempo && d.tempo < ymd() && jns === 'utang' && 'Tanggal pelunasan sudah lewat.', d.mulai && d.sampai && d.sampai < d.mulai && 'Tanggal selesai lebih awal dari tanggal mulai.'].filter(Boolean) as string[]
  const buat = async () => {
    if (kurang.length && !await tanya({ judul: 'Masih ada yang kosong', isi: `Belum diisi: ${kurang.join(', ')}. Bagian itu akan tercetak sebagai titik-titik.`, ya: 'Tetap buat', tidak: 'Isi dulu' })) return
    k.jalan('Menyusun surat', async () => {
      const w = await Penulis.buat(true, 68), S = { size: 11.8, lh: 1.5 }, TITIK = '........................', c = (key: string) => d[key]?.trim() || TITIK, tempat = `${c('kota')}, ${tgl(ymd(), { day: 'numeric', month: 'long', year: 'numeric' })}`
      if (p.judul) w.teks(p.judul, { size: 14, f: w.bold, rata: 'tengah', setelah: 18 })
      else { w.teks(tempat, { ...S, rata: 'kanan', setelah: 6 }); w.teks(`Perihal: ${p.perihal}${d.lampiran && jns === 'lamaran' ? '\nLampiran: 1 berkas' : ''}`, { ...S, setelah: 14 }); w.teks(`Yth. ${c('kepada')}\ndi tempat`, { ...S, setelah: 14 }) }
      for (const b of isi.replaceAll('…', TITIK).split('\n')) {
        const m = b.match(/^([A-Z][\w/ ]{2,16}): (.+)$/), n = b.match(/^(\d+)\. (.+)$/)
        if (m) { w.butuh(20); const y = w.y; w.teks(m[1], { ...S, x: w.m + 20, w: 110 }); w.y = y; w.teks(':', { ...S, x: w.m + 130, w: 8 }); w.y = y; w.teks(m[2], { ...S, x: w.m + 138, w: w.lebar - 138 }) }
        else if (n) { w.butuh(20); const y = w.y; w.teks(n[1] + '.', { ...S, w: 20 }); w.y = y; w.teks(n[2], { ...S, x: w.m + 20, w: w.lebar - 20, rata: 'penuh' }) }
        else if (b === 'KHUSUS') w.teks(b, { ...S, f: w.bold, rata: 'tengah' })
        else if (!b) w.y -= 9; else w.teks(b, { ...S, rata: 'penuh' })
      }
      const adaSaksi = p.saksi && (d.saksi1 || d.saksi2)
      w.butuh(adaSaksi ? 270 : 150); w.y -= 24; if (p.judul) w.teks(tempat, { ...S, rata: 'kanan', setelah: 8 })
      let y = w.y; const L = w.lebar / 2 - 12, kn = w.m + w.lebar - L
      const ttd = (t: string, n: string, x: number, meterai?: boolean) => { w.y = y; w.teks(t, { ...S, x, w: L, rata: 'tengah' }); if (meterai) { w.y = y - 62; w.teks('Meterai', { size: 9, x, w: L, rata: 'tengah', warna: [.55, .57, .6] }) } w.y = y - 92; w.teks(n, { ...S, x, w: L, rata: 'tengah' }) }
      if (p.duaTtd) { const [a, b] = jns === 'utang' ? ['nama', 'namaB'] : ['namaB', 'nama']; ttd(p.duaTtd[0], `(${c(a)})`, w.m, jns === 'utang'); ttd(p.duaTtd[1], `(${c(b)})`, kn, true) } else ttd(p.judul ? 'Yang menyatakan,' : 'Hormat saya,', c('nama'), kn, p.meterai)
      if (adaSaksi) { y = w.y - 20; ttd('Saksi pertama', `(${c('saksi1')})`, w.m); ttd('Saksi kedua', `(${c('saksi2')})`, kn) }
      setJadi([{ name: `${p.berkas}${d.nama ? ' ' + d.nama.trim() : ''}.pdf`, blob: await jadiPdf(w.d) }]); if (catatanHilang()) kabar(catatanHilang(), true)
    })
  }
  return <>
    <div className="pilih lipat" role="radiogroup" aria-label="Jenis surat">{Object.entries(POLA).map(([id, x]) => <button type="button" role="radio" key={id} aria-checked={id === jns} onClick={() => { setJns(id); setJadi([]) }}>{x.nama}</button>)}</div>
    <div className="kotak"><h2>Data kamu</h2><Kolom label="Nama"><Teks value={d.nama ?? ''} on={x => set('nama', x)} autoComplete="name" /></Kolom><Kolom label="Alamat"><Teks value={d.alamat ?? ''} on={x => set('alamat', x)} /></Kolom><div className="dua"><Kolom label="Telepon"><Teks type="tel" value={d.telp ?? ''} on={x => set('telp', x)} /></Kolom><Kolom label="Kota surat"><Teks value={d.kota ?? ''} on={x => set('kota', x)} /></Kolom></div></div>
    <div className="kotak"><h2>{p.nama}</h2>{p.tujuan && <Kolom label="Kepada"><Teks value={d.kepada ?? ''} on={x => set('kepada', x)} placeholder="HRD PT Maju Bersama" /></Kolom>}{p.isian.map(([key, l, c, boleh]) => <Kolom key={jns + key} label={boleh ? `${l} (opsional)` : l}>{c === 'uang' ? <Uang value={Number(d[key]) || 0} on={x => set(key, String(x || ''))} /> : <Teks type={c === 'date' ? 'date' : 'text'} inputMode={key.startsWith('nik') ? 'numeric' : undefined} value={d[key] ?? ''} on={x => set(key, x)} placeholder={c === 'date' ? undefined : c} />}</Kolom>)}</div>
    <div className="kotak"><h2>Isi surat</h2>{u && u.dasar !== asli && <Catatan awas>Datamu berubah setelah isi surat ini kamu sunting, jadi perubahannya belum masuk. Betulkan sendiri di bawah, atau kembalikan ke isi otomatis.</Catatan>}<Area rows={16} value={isi} on={teks => { setSunting(o => ({ ...o, [jns]: { teks, dasar: o[jns]?.dasar ?? asli } })); setJadi([]) }} aria-label="Isi surat" /><div className="aksi kiri">{u && <Btn kecil onClick={async () => { if (await tanya({ judul: 'Kembalikan ke isi otomatis?', isi: 'Suntinganmu pada surat ini akan hilang.', ya: 'Kembalikan', bahaya: true })) lepas() }}>Kembalikan ke isi otomatis</Btn>}<Btn kecil ikon={Copy} onClick={() => navigator.clipboard.writeText(isi).then(() => kabar('Isi surat disalin'), () => kabar('Tidak bisa menyalin.', true))}>Salin</Btn></div></div>
    {salah.map(s => <Catatan awas key={s}>{s}</Catatan>)}
    {kurang.length > 0 && <Catatan>Belum diisi: {kurang.join(', ')}.</Catatan>}
    {p.meterai && <Catatan>Surat ini menyediakan tempat meterai. Untuk perjanjian bernilai besar, minta notaris atau ahli hukum memeriksanya.</Catatan>}
    {k.bar ?? <Btn jenis="utama" penuh onClick={buat}>Buat PDF</Btn>}<Hasil files={jadi} dari="surat" />
  </>
}
