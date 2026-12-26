import { useState } from 'react'
import { Check, Plus, ShareNetwork, ShoppingCartSimple, X } from '@phosphor-icons/react'
import { Btn, Kosong, Lembar, Kolom, Teks, Uang } from '../ui/kit'
import { kabar, terhapus } from '../ui/dialog'
import { useStored } from '../lib/store'
import { bagikanTeks } from '../lib/files'
import { getar } from '../lib/notif'
import { rp } from '../lib/format'
import { uid } from '../lib/store'

export interface Beli { id: string; nama: string; ok: boolean; harga: number }
export default function Belanja() {
  const [l, setL] = useStored<Beli[]>('belanja', []), [t, setT] = useState(''), [u, setU] = useState<Beli | null>(null), sisa = l.filter(x => !x.ok), sudah = l.filter(x => x.ok), total = l.reduce((a, x) => a + x.harga, 0), diambil = sudah.reduce((a, x) => a + x.harga, 0)
  // Daftar yang ditempel dari WhatsApp langsung pecah per baris, tanpa nomor dan tanda hubungnya.
  const tambah = (s: string) => { const b = s.split(/[\n,;]+/).map(x => x.replace(/^\s*(?:[-*•▢☐]|\d+[.)])\s*/, '').trim()).filter(Boolean); if (b.length) setL(o => [...o, ...b.map(nama => ({ id: uid(), nama, ok: false, harga: 0 }))]); setT('') }
  const Baris = (x: Beli) => <li key={x.id}><button type="button" className="butir-b" aria-pressed={x.ok} onClick={() => { getar(); setL(o => o.map(y => (y.id === x.id ? { ...y, ok: !y.ok } : y))) }}><span className={'centang' + (x.ok ? ' ok' : '')}>{x.ok && <Check size={17} weight="bold" />}</span><span className={x.ok ? 'coret' : ''}>{x.nama}</span></button><button type="button" className="btn polos kecil" aria-label={`Harga ${x.nama}`} onClick={() => setU(x)}>{x.harga ? rp(x.harga) : 'Harga'}</button></li>
  return <><form className="tambah" onSubmit={e => { e.preventDefault(); tambah(t) }}><input className="isian" style={{ background: 'var(--muka)' }} aria-label="Barang" placeholder="Telur, beras 5 kg, sabun" enterKeyHint="done" autoComplete="off" value={t} onChange={e => setT(e.target.value)} onPaste={e => { const s = e.clipboardData.getData('text'); if (s.includes('\n')) { e.preventDefault(); tambah(s) } }} /><button type="submit" className="ikon-btn" aria-label="Tambah"><Plus size={22} weight="bold" /></button></form>
    {!l.length && <Kosong ikon={ShoppingCartSimple} judul="Mau beli apa?">Tulis satu per satu, pisahkan dengan koma, atau tempel daftar dari WhatsApp.</Kosong>}
    {sisa.length > 0 && <div className="kotak"><ul className="daftar">{sisa.map(Baris)}</ul></div>}
    {sudah.length > 0 && <div className="kotak"><div className="baris-ket"><h2>Sudah diambil</h2><Btn kecil jenis="polos" onClick={() => { setL(o => o.filter(x => !x.ok)); terhapus(`${sudah.length} barang dihapus`, () => setL(o => [...o, ...sudah])) }}>Hapus</Btn></div><ul className="daftar">{sudah.map(Baris)}</ul></div>}
    {total > 0 && <div className="kotak"><div className="rinci">{diambil > 0 && <div><span>Sudah di keranjang</span><b>{rp(diambil)}</b></div>}<div className="tebal"><span>Perkiraan semuanya</span><span data-testid="total">{rp(total)}</span></div></div></div>}
    {l.length > 0 && <Btn ikon={ShareNetwork} onClick={async () => { if ((await bagikanTeks((sisa.length ? sisa : l).map(x => '- ' + x.nama).join('\n'))) === 'disalin') kabar('Daftar disalin') }}>Kirim daftar</Btn>}
    <Lembar buka={!!u} tutup={() => setU(null)} judul={u?.nama ?? ''}>{u && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); setL(o => o.map(x => (x.id === u.id ? { ...u, nama: u.nama.trim() || x.nama } : x))); setU(null) }}><Kolom label="Barang"><Teks value={u.nama} on={nama => setU({ ...u, nama })} /></Kolom><Kolom label="Harga"><Uang autoFocus value={u.harga} on={harga => setU({ ...u, harga })} /></Kolom><div className="aksi"><Btn ikon={X} onClick={() => { const i = l.findIndex(x => x.id === u.id), x = l[i]; setL(o => o.filter(y => y.id !== u.id)); setU(null); terhapus(`${x.nama} dihapus`, () => setL(o => [...o.slice(0, i), x, ...o.slice(i)])) }}>Hapus</Btn><Btn jenis="utama" type="submit">Simpan</Btn></div></form>}</Lembar></>
}
