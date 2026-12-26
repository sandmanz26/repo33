import { Fragment, useState } from 'react'
import { MagnifyingGlass, X } from '@phosphor-icons/react'
import { ALAT, KATEGORI, alatTampil, cariAlat, isiKat, saring, tidakAda, warnaKat, type Alat } from './catalog'
import { pergi } from './lib/router'
import { useStored } from './lib/store'
import { IkonBtn } from './ui/kit'

function Petak({ a, rinci }: { a: Alat; rinci?: boolean }) {
  return <button type="button" className={'petak ' + warnaKat(a.kat)} onClick={() => pergi('alat/' + a.id)}><span className="cip"><a.ikon size={22} weight="bold" /></span><span>{a.nama}{rinci && <small>{a.singkat}</small>}</span></button>
}

export function Rumah() {
  const [q, setQ] = useState(''), [buka, setBuka] = useStored<string | null>('laci-terbuka', null), [sematan] = useStored<string[]>('sematan', []), [terakhir] = useStored<string[]>('terakhir', []), [, setKerja] = useStored<boolean | null>('alat-kerja', null), l = alatTampil(), kerja = l.length === ALAT.length
  const hasil = saring(q), tersimpan = q.trim() && !kerja ? saring(q, ALAT).filter(a => a.kat === 'kerja').slice(0, 2) : [], cepat = [...new Set([...sematan, ...terakhir])].map(cariAlat).filter(a => a && l.includes(a)).slice(0, 8) as Alat[]
  const baris = [0, 2, 4, 6, 8].map(i => KATEGORI.slice(i, i + 2)).filter(b => kerja || b[0].id !== 'kerja')
  return <main className="rumah">
    <header><h1>Laci</h1><span>{l.length} alat, tanpa langganan</span></header>
    <div className="cari"><MagnifyingGlass size={22} weight="bold" /><input type="search" enterKeyHint="search" placeholder="Mau mengerjakan apa?" aria-label="Cari alat" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && hasil[0]) pergi('alat/' + hasil[0].id) }} />{q && <IkonBtn ikon={X} label="Hapus pencarian" onClick={() => setQ('')} />}</div>
    {q.trim() ? <div className="daftar-alat" role="region" aria-label="Hasil pencarian">{tidakAda(q) && <p className="redup" style={{ padding: '10px 10px 6px' }}>{tidakAda(q)}</p>}{hasil.length ? hasil.map(a => <Petak key={a.id} a={a} rinci />) : !tidakAda(q) && !tersimpan.length && <p className="kosong">Tidak ada alat untuk “{q}”. Coba kata lain, misalnya “pdf”, “200 kb”, atau “gaji”.</p>}{tersimpan.length > 0 && <button type="button" className="catatan" style={{ width: '100%', textAlign: 'left', marginTop: 8 }} onClick={() => setKerja(true)}><span>{tersimpan.map(a => a.nama).join(' dan ')} ada di laci Kerja, yang masih disimpan. <b>Tampilkan</b></span></button>}</div> : <>
      {cepat.length > 0 && <div className="baris-cepat" aria-label="Sematan dan terakhir dipakai">{cepat.map(a => <button type="button" key={a.id} className={warnaKat(a.kat)} onClick={() => pergi('alat/' + a.id)}><span className="cip"><a.ikon size={20} weight="bold" /></span>{a.nama}</button>)}</div>}
      <div className="lemari">{baris.map((b, i) => <Fragment key={i}>
        {b.map(k => <button type="button" key={k.id} className={'panel ' + k.warna + (k.id === 'kerja' ? ' lebar' : '')} aria-expanded={buka === k.id} aria-controls={'rak-' + k.id} onClick={() => setBuka(buka === k.id ? null : k.id)}><span className="kenop" /><b>{k.nama}</b><small>{isiKat(k)}</small></button>)}
        {b.map(k => buka === k.id && <div className="rak" id={'rak-' + k.id} key={k.id}><ul>{ALAT.filter(a => a.kat === k.id).map(a => <li key={a.id}><Petak a={a} /></li>)}</ul></div>)}
      </Fragment>)}</div>
      <p className="janji">Semua berkas dan catatanmu diproses dan disimpan di perangkat ini. Tidak ada akun, iklan, atau server. <button type="button" onClick={() => pergi('atur', true)}>Cadangkan datamu</button></p>
    </>}
  </main>
}
