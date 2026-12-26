import { useState } from 'react'
import { Check, Plus, X } from '@phosphor-icons/react'
import { Btn, Desimal, IkonBtn, Kolom, Pilih, Uang } from '../ui/kit'
import { num, rp } from '../lib/format'

const S = { g: ['gram', 100, '100 g'], ml: ['ml', 100, '100 ml'], buah: ['buah', 1, 'buah'] } as const
export default function BandingHarga() {
  const [s, setS] = useState<keyof typeof S>('g'), [l, setL] = useState([{ h: 0, n: 0 }, { h: 0, n: 0 }]), [sat, kali, per] = S[s], tiap = l.map(x => (x.h && x.n ? (x.h / x.n) * kali : 0)), ada = tiap.filter(Boolean), murah = Math.min(...ada), mahal = Math.max(...ada), ubah = (i: number, g: object) => setL(o => o.map((x, j) => (j === i ? { ...x, ...g } : x)))
  return <>{ada.length > 1 && <div className="kotak"><div className="jawab" data-testid="termurah"><b>{mahal - murah < murah * .001 ? 'Sama saja' : `Barang ${tiap.map((t, i) => (t === murah ? String.fromCharCode(65 + i) : '')).filter(Boolean).join(' dan ')}`}</b><span>{mahal - murah < murah * .001 ? 'Harganya setara' : `lebih murah ${num((1 - murah / mahal) * 100)}% daripada yang termahal`}</span></div></div>}
    <Pilih berjudul label="Satuan isi" value={s} on={setS} opsi={[['g', 'Gram'], ['ml', 'Mililiter'], ['buah', 'Buah']]} />
    {l.map((x, i) => <div className="kotak" key={i}><div className="baris-ket"><h2 style={{ whiteSpace: 'nowrap' }}>Barang {String.fromCharCode(65 + i)}</h2>{tiap[i] > 0 ? <span style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 650, color: tiap[i] === murah && ada.length > 1 ? 'var(--baik)' : undefined }}>{tiap[i] === murah && ada.length > 1 && <Check weight="bold" />}{rp(tiap[i])}/{per}</span> : l.length > 2 && <IkonBtn ikon={X} label={`Hapus barang ${String.fromCharCode(65 + i)}`} onClick={() => setL(o => o.filter((_, j) => j !== i))} />}</div><div className="dua"><Kolom label="Harga"><Uang value={x.h} on={h => ubah(i, { h })} /></Kolom><Kolom label="Isi"><Desimal ribuan value={x.n || undefined} on={n => ubah(i, { n })} akhiran={sat} /></Kolom></div></div>)}
    {l.length < 5 && <Btn ikon={Plus} onClick={() => setL(o => [...o, { h: 0, n: 0 }])}>Barang lain</Btn>}<p className="redup">1 kg = 1.000 gram, 1 liter = 1.000 ml.</p></>
}
