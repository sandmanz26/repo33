import { useState } from 'react'
import { ArrowRight, Plus, ShareNetwork, Trash, UsersThree, X } from '@phosphor-icons/react'
import { Btn, Catatan, IkonBtn, Kolom, Kosong, Langkah, Lembar, Pilih, Teks, Uang } from '../ui/kit'
import { uid, useStored } from '../lib/store'
import { rp, tgl, ymd } from '../lib/format'
import { porsi, saldo, transferMinimal, type Belanja } from '../lib/uang'
import { bagikanTeks } from '../lib/files'
import { kabar, tanya } from '../ui/dialog'

interface Grup { id: string; nama: string; orang: string[]; belanja: Belanja[]; lunas: { dari: string; ke: string; jumlah: number }[] }
interface Struk { orang: string[]; item: { id: string; apa: string; harga: number; siapa: string[] }[]; pajak: number; layanan: number; diskon: number }

function TambahOrang({ ada, on }: { ada: string[]; on: (n: string) => void }) {
  const [n, setN] = useState(''), tambah = () => { const x = n.trim(); if (!x) return; if (ada.some(a => a.toLowerCase() === x.toLowerCase())) return kabar(`${x} sudah ada. Pakai nama lain.`, true); on(x); setN('') }
  return <form style={{ display: 'flex', gap: 8 }} onSubmit={e => { e.preventDefault(); tambah() }}><Teks value={n} on={setN} placeholder="Nama orang" aria-label="Nama orang" maxLength={24} /><Btn type="submit" ikon={Plus}>Tambah</Btn></form>
}
const Cip = ({ orang, hapus }: { orang: string[]; hapus: (o: string) => void }) => <div className="aksi kiri">{orang.map(o => <Btn kecil key={o} onClick={() => hapus(o)} aria-label={`Keluarkan ${o}`}>{o}<X size={14} weight="bold" /></Btn>)}</div>

function BagiStruk() {
  const [s, setS] = useStored<Struk>('struk', { orang: [], item: [], pajak: 10, layanan: 0, diskon: 0 }), u = (p: Partial<Struk>) => setS(o => ({ ...o, ...p })), ui = (id: string, p: Partial<Struk['item'][0]>) => u({ item: s.item.map(i => (i.id === id ? { ...i, ...p } : i)) })
  const sub: Record<string, number> = Object.fromEntries(s.orang.map(o => [o, 0])); for (const i of s.item) for (const [o, v] of Object.entries(porsi({ jumlah: i.harga, bagi: Object.fromEntries(i.siapa.filter(x => s.orang.includes(x)).map(x => [x, 1])) }))) sub[o] += v
  const jml = s.item.reduce((a, i) => a + i.harga, 0), kena = Object.values(sub).reduce((a, b) => a + b, 0), dasar = Math.max(0, jml - s.diskon), layanan = (dasar * s.layanan) / 100, total = Math.round(dasar + layanan + ((dasar + layanan) * s.pajak) / 100), akhir = porsi({ jumlah: kena ? Math.round((total * kena) / jml) : 0, bagi: sub })
  const pesan = `Bagi tagihan\n${s.orang.map(o => `${o}: ${rp(akhir[o] ?? 0)}`).join('\n')}\nTotal: ${rp(total)}${s.pajak || s.layanan ? ' (termasuk pajak dan layanan)' : ''}`
  return <>
    <div className="kotak"><h2>Siapa saja?</h2>{s.orang.length > 0 && <Cip orang={s.orang} hapus={o => u({ orang: s.orang.filter(x => x !== o), item: s.item.map(i => ({ ...i, siapa: i.siapa.filter(x => x !== o) })) })} />}<TambahOrang ada={s.orang} on={n => u({ orang: [...s.orang, n] })} /></div>
    {s.orang.length > 0 && <div className="kotak"><h2>Pesanan</h2>{s.item.map(i => <div key={i.id} style={{ display: 'grid', gap: 8, borderBottom: '1px solid var(--garis)', paddingBottom: 14 }}><div style={{ display: 'grid', gridTemplateColumns: '1fr 130px 44px', gap: 8 }}><Teks value={i.apa} on={apa => ui(i.id, { apa })} placeholder="Ayam geprek" aria-label="Nama pesanan" /><Uang value={i.harga} on={harga => ui(i.id, { harga })} aria-label="Harga" /><IkonBtn ikon={Trash} label="Hapus pesanan" onClick={() => u({ item: s.item.filter(x => x.id !== i.id) })} /></div>
      <div className="pilih lipat" role="group" aria-label="Dipesan oleh">{s.orang.map(o => { const ya = i.siapa.includes(o); return <button type="button" role="checkbox" aria-checked={ya} key={o} onClick={() => ui(i.id, { siapa: ya ? i.siapa.filter(x => x !== o) : [...i.siapa, o] })}>{o}</button> })}</div></div>)}
      <Btn ikon={Plus} onClick={() => u({ item: [...s.item, { id: uid(), apa: '', harga: 0, siapa: [...s.orang] }] })}>Tambah pesanan</Btn></div>}
    {s.item.length > 0 && <><div className="kotak"><Kolom baris label="Pajak"><Langkah label="pajak" value={s.pajak} on={pajak => u({ pajak })} max={20} akhiran="%" /></Kolom><Kolom baris label="Biaya layanan"><Langkah label="layanan" value={s.layanan} on={layanan => u({ layanan })} max={15} step={.5} akhiran="%" /></Kolom><Kolom baris label="Diskon"><Uang value={s.diskon} on={diskon => u({ diskon })} style={{ width: 160 }} /></Kolom></div>
      {kena < jml && <Catatan awas>Ada pesanan yang belum dipilih pemiliknya, senilai {rp(jml - kena)}.</Catatan>}
      <div className="kotak"><h2>Bagian masing-masing</h2><div className="rinci" data-testid="bagian">{s.orang.map(o => <div key={o}><span>{o}</span><b>{rp(akhir[o] ?? 0)}</b></div>)}<div className="tebal"><span>Total struk</span><span>{rp(total)}</span></div></div><div className="aksi"><Btn jenis="utama" ikon={ShareNetwork} onClick={async () => { if (await bagikanTeks(pesan) === 'disalin') kabar('Disalin, tinggal tempel di grup') }}>Kirim ke grup</Btn><Btn onClick={() => u({ item: [] })}>Struk baru</Btn></div></div></>}
  </>
}

function LayarGrup({ g, on, tutup }: { g: Grup; on: (g: Grup | null) => void; tutup: () => void }) {
  const [b, setB] = useState<Belanja | null>(null), s = saldo(g.orang, g.belanja, g.lunas), tf = transferMinimal(s), tot = g.belanja.reduce((a, x) => a + x.jumlah, 0)
  const pakai = (o: string) => g.belanja.some(x => x.bayar === o || x.bagi[o]) || g.lunas.some(l => l.dari === o || l.ke === o)
  const pesan = `${g.nama}: total ${rp(tot)}\n${tf.length ? tf.map(t => `${t.dari} bayar ${t.ke} ${rp(t.jumlah)}`).join('\n') : 'Semua sudah lunas.'}`, bobot = b ? Object.values(b.bagi).reduce((a, x) => a + x, 0) : 0, P = b ? porsi(b) : {}
  return <>
    <div className="aksi kiri" style={{ alignItems: 'center' }}><Btn kecil onClick={tutup}>Semua grup</Btn><h2 style={{ flex: 1 }}>{g.nama}</h2><IkonBtn ikon={Trash} label="Hapus grup" onClick={async () => { if (await tanya({ judul: `Hapus ${g.nama}?`, isi: 'Semua catatan belanjanya ikut terhapus.', ya: 'Hapus', bahaya: true })) on(null) }} /></div>
    <div className="kotak"><h2>Orang</h2><Cip orang={g.orang} hapus={o => pakai(o) ? kabar(`${o} masih punya catatan belanja, jadi belum bisa dikeluarkan.`, true) : on({ ...g, orang: g.orang.filter(x => x !== o) })} /><TambahOrang ada={g.orang} on={n => on({ ...g, orang: [...g.orang, n] })} /></div>
    <Btn jenis="utama" ikon={Plus} penuh disabled={g.orang.length < 2} onClick={() => setB({ id: '', apa: '', jumlah: 0, bayar: g.orang[0], bagi: Object.fromEntries(g.orang.map(o => [o, 1])), tgl: ymd() })}>Tambah belanja</Btn>
    {g.belanja.length > 0 && <div className="kotak"><h2>Siapa bayar siapa</h2>{tf.length ? <ul className="daftar" data-testid="transfer">{tf.map((t, i) => <li key={i}><span className="utama-b"><b>{t.dari} <ArrowRight weight="bold" /> {t.ke}</b><small>{rp(t.jumlah)}</small></span><Btn kecil onClick={() => { on({ ...g, lunas: [...g.lunas, t] }); kabar(`${t.dari} ke ${t.ke} lunas`) }}>Tandai lunas</Btn></li>)}</ul> : <p>Semua sudah lunas.</p>}
      <div className="rinci">{g.orang.map(o => <div key={o}><span>{o}</span><span className={s[o] > 0 ? 'masuk' : ''}>{s[o] > 0 ? `akan menerima ${rp(s[o])}` : s[o] < 0 ? `perlu bayar ${rp(-s[o])}` : 'impas'}</span></div>)}</div>
      <div className="aksi"><Btn ikon={ShareNetwork} onClick={async () => { if (await bagikanTeks(pesan) === 'disalin') kabar('Disalin, tinggal tempel di grup') }}>Kirim ke grup</Btn>{g.lunas.length > 0 && <Btn onClick={() => on({ ...g, lunas: g.lunas.slice(0, -1) })}>Batalkan pelunasan terakhir</Btn>}</div></div>}
    <div className="kotak"><h2>Belanja</h2>{g.belanja.length ? <><ul className="daftar">{[...g.belanja].reverse().map(x => <li key={x.id}><button type="button" className="utama-b" onClick={() => setB(x)}><b>{x.apa || 'Belanja'}</b><small>{x.bayar} yang bayar, {tgl(x.tgl, { day: 'numeric', month: 'short' })}</small></button><span className="nilai">{rp(x.jumlah)}</span></li>)}</ul><div className="rinci"><div className="tebal"><span>Total</span><span>{rp(tot)}</span></div></div></> : <p className="redup">{g.orang.length < 2 ? 'Tambahkan minimal dua orang dulu.' : 'Belum ada belanja.'}</p>}</div>
    <Lembar buka={!!b} tutup={() => setB(null)} judul={b?.id ? 'Ubah belanja' : 'Tambah belanja'}>{b && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); if (!b.jumlah || !bobot) return; on({ ...g, belanja: b.id ? g.belanja.map(x => (x.id === b.id ? b : x)) : [...g.belanja, { ...b, id: uid() }] }); setB(null) }}>
      <Kolom label="Untuk apa"><Teks value={b.apa} on={apa => setB({ ...b, apa })} placeholder="Bensin" autoFocus /></Kolom><Kolom label="Jumlah"><Uang value={b.jumlah} on={jumlah => setB({ ...b, jumlah })} /></Kolom><Pilih label="Siapa yang bayar" value={b.bayar} on={bayar => setB({ ...b, bayar })} opsi={g.orang.map(o => [o, o] as const)} />
      <div><span className="lbl">Dibagi ke</span><p className="hint">Isi 0 untuk yang tidak ikut, 2 untuk yang menanggung dua bagian.</p>{g.orang.map(o => <Kolom baris key={o} label={o} hint={b.jumlah > 0 ? rp(P[o] ?? 0) : undefined}><Langkah label={`bagian ${o}`} value={b.bagi[o] ?? 0} on={n => setB({ ...b, bagi: { ...b.bagi, [o]: n } })} max={20} /></Kolom>)}</div>
      <div className="aksi">{b.id && <Btn onClick={() => { on({ ...g, belanja: g.belanja.filter(x => x.id !== b.id) }); setB(null) }}>Hapus</Btn>}<Btn jenis="utama" type="submit" disabled={!b.jumlah || !bobot}>Simpan</Btn></div></form>}</Lembar>
  </>
}

export default function Patungan() {
  const [mode, setMode] = useStored<'grup' | 'struk'>('patungan-mode', 'struk'), [gs, setGs] = useStored<Grup[]>('patungan', []), [id, setId] = useState<string | null>(null), [nama, setNama] = useState(''), g = gs.find(x => x.id === id)
  if (g) return <LayarGrup g={g} tutup={() => setId(null)} on={n => { setGs(o => (n ? o.map(x => (x.id === g.id ? n : x)) : o.filter(x => x.id !== g.id))); if (!n) setId(null) }} />
  return <><Pilih label="Mode" value={mode} on={setMode} opsi={[['struk', 'Satu struk'], ['grup', 'Perjalanan & grup']]} />
    {mode === 'struk' ? <BagiStruk /> : <><div className="kotak"><h2>Grup baru</h2><form style={{ display: 'flex', gap: 8 }} onSubmit={e => { e.preventDefault(); if (!nama.trim()) return; const n: Grup = { id: uid(), nama: nama.trim(), orang: [], belanja: [], lunas: [] }; setGs(o => [n, ...o]); setId(n.id); setNama('') }}><Teks value={nama} on={setNama} placeholder="Liburan Jogja" aria-label="Nama grup" /><Btn type="submit" jenis="utama">Buat</Btn></form></div>
      <div className="kotak">{gs.length ? <ul className="daftar">{gs.map(x => <li key={x.id}><button type="button" className="utama-b" onClick={() => setId(x.id)}><b>{x.nama}</b><small>{x.orang.length} orang, {x.belanja.length} belanja</small></button><span className="nilai">{rp(x.belanja.reduce((a, b) => a + b.jumlah, 0))}</span></li>)}</ul> : <Kosong ikon={UsersThree} judul="Belum ada grup">Cocok untuk liburan, kos, atau acara dengan banyak pengeluaran.</Kosong>}</div></>}</>
}
