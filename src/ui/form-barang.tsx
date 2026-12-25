import { useState } from 'react'
import { Barcode, Camera } from '@phosphor-icons/react'
import { Btn, Desimal, Kolom, Lembar, Saklar, Teks, Uang } from './kit'
import { Pemindai } from './pemindai'
import { Foto } from './foto'
import { LembarKamera } from './lembar-kamera'
import { getVal, setVal, uid } from '../lib/store'
import { cariKode, gerakStok, type Barang, type Mutasi } from '../lib/toko'
import { getar } from '../lib/notif'

export const barangKosong = (kode = '', nama = ''): Barang => ({ id: '', nama, kode, jual: 0, modal: 0, stok: 0, min: 0, satuan: 'pcs', kat: '', lokasi: '' })
/** Mengubah stok beserta catatan mutasinya, dari data terbaru. */
export function ubahStok(g: Parameters<typeof gerakStok>[2]) { const h = gerakStok(getVal<Barang[]>('toko-barang', []), getVal<Mutasi[]>('toko-mutasi', []), g, uid); setVal('toko-barang', h.barang); setVal('toko-mutasi', h.mutasi) }

export function FormBarang({ awal, tutup, simpan, hapus }: { awal: Barang; tutup: () => void; simpan: (b: Barang) => void; hapus?: () => void }) {
  const [b, setB] = useState(awal), [scan, setScan] = useState(false), [kam, setKam] = useState(false), set = (p: Partial<Barang>) => setB(o => ({ ...o, ...p })), semua = getVal<Barang[]>('toko-barang', []), ganda = b.kode ? cariKode(semua.filter(x => x.id !== b.id), b.kode) : undefined, baru = !awal.id
  const lanjut = () => {
    // Stok awal dicatat sebagai barang masuk supaya riwayatnya cocok dengan jumlahnya.
    const x: Barang = { ...b, id: b.id || uid(), nama: b.nama.trim(), stok: baru ? 0 : awal.stok }, l = getVal<Barang[]>('toko-barang', []); setVal('toko-barang', baru ? [...l, x] : l.map(y => (y.id === x.id ? { ...x, stok: y.stok } : y)))
    if (baru && b.stok) ubahStok([{ b: x.id, n: b.stok, jns: 'masuk', ket: 'Stok awal' }]); simpan(getVal<Barang[]>('toko-barang', []).find(y => y.id === x.id)!)
  }
  return <><Lembar buka={!scan && !kam} tutup={tutup} judul={baru ? 'Barang baru' : 'Ubah barang'}><form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); lanjut() }}>
    <Kolom label="Nama barang"><Teks autoFocus={baru} value={b.nama} on={nama => set({ nama })} placeholder="Kopi susu botol 250 ml" maxLength={80} /></Kolom>
    <Kolom label="Barcode atau kode" hint={ganda ? <span style={{ color: 'var(--bahaya)' }}>Kode ini sudah dipakai {ganda.nama}.</span> : undefined}><span style={{ display: 'flex', gap: 8 }}><Teks value={b.kode} on={kode => set({ kode: kode.trim() })} placeholder="Boleh kosong" aria-label="Barcode atau kode" /><Btn type="button" ikon={Barcode} onClick={() => setScan(true)}>Pindai</Btn></span></Kolom>
    <div className="dua"><Kolom label="Harga jual"><Uang value={b.jual} on={jual => set({ jual })} /></Kolom><Kolom label="Harga modal"><Uang value={b.modal} on={modal => set({ modal })} /></Kolom></div>
    <Saklar label="Hitung stoknya" hint="Matikan untuk jasa atau barang yang dibuat saat dipesan." value={!b.tanpaStok} on={v => set({ tanpaStok: !v })} />
    {!b.tanpaStok && <div className="dua">{baru && <Kolom label="Stok sekarang"><Desimal ribuan value={b.stok} on={stok => set({ stok })} /></Kolom>}<Kolom label="Ingatkan kalau sisa"><Desimal ribuan value={b.min} on={min => set({ min })} /></Kolom></div>}
    <div className="dua"><Kolom label="Satuan"><Teks value={b.satuan} on={satuan => set({ satuan })} list="satuan" maxLength={12} /></Kolom><Kolom label="Kategori"><Teks value={b.kat} on={kat => set({ kat })} list="kat-brg" maxLength={30} /></Kolom></div><datalist id="satuan">{['pcs', 'dus', 'kg', 'liter', 'meter', 'porsi', 'lusin', 'sak'].map(x => <option key={x} value={x} />)}</datalist><datalist id="kat-brg">{[...new Set(semua.map(x => x.kat).filter(Boolean))].map(x => <option key={x} value={x} />)}</datalist>
    <div className="dua"><Kolom label="Disimpan di"><Teks value={b.lokasi} on={lokasi => set({ lokasi })} placeholder="Rak 3" maxLength={40} /></Kolom><Kolom label="Kedaluwarsa"><Teks type="date" value={b.kedaluwarsa ?? ''} on={v => set({ kedaluwarsa: v || undefined })} /></Kolom></div>
    <div className="aksi kiri">{b.foto && <span style={{ width: 64 }}><Foto k={b.foto} /></span>}<Btn type="button" ikon={Camera} onClick={() => setKam(true)}>{b.foto ? 'Ganti foto' : 'Tambah foto'}</Btn></div>
    <div className="aksi">{hapus && <Btn type="button" onClick={hapus}>Hapus</Btn>}<Btn jenis="utama" type="submit" disabled={!b.nama.trim() || !!ganda}>Simpan</Btn></div></form></Lembar>
    <Lembar buka={scan} tutup={() => setScan(false)} judul="Pindai barcode">{scan && <Pemindai on={k => { getar(); set({ kode: k }); setScan(false) }} />}</Lembar>
    <LembarKamera buka={kam} tutup={() => setKam(false)} satu judul="Foto barang" on={foto => set({ foto })} /></>
}
