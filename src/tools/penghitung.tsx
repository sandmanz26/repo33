import { ArrowCounterClockwise, Minus, Plus, X } from '@phosphor-icons/react'
import { Btn, IkonBtn, Kolom, Pilih, Teks } from '../ui/kit'
import { terhapus } from '../ui/dialog'
import { useStored } from '../lib/store'
import { getar } from '../lib/notif'
import { num } from '../lib/format'
import { uid } from '../lib/store'

interface H { id: string; nama: string; n: number; target: number }
const AWAL: H[] = [{ id: 'a', nama: '', n: 0, target: 0 }]
export default function Penghitung() {
  const [l, setL] = useStored<H[]>('penghitung', AWAL), [pilih, setPilih] = useStored('penghitung-kini', 'a'), x = l.find(y => y.id === pilih) ?? l[0], ubah = (g: Partial<H> | ((o: H) => Partial<H>)) => setL(o => o.map(y => (y.id === x.id ? { ...y, ...(typeof g === 'function' ? g(y) : g) } : y)))
  // Bergetar kuat di tiap kelipatan target, jadi zikir atau hitungan bisa jalan tanpa melihat layar.
  const tambah = () => { const n = x.n + 1; getar(x.target > 0 && n % x.target === 0); ubah(o => ({ n: o.n + 1 })) }, dalam = x.target ? x.n % x.target || (x.n ? x.target : 0) : x.n, putaran = x.target ? Math.floor(x.n / x.target) : 0
  return <>{l.length > 1 && <Pilih berjudul label="Penghitung" value={x.id} on={setPilih} opsi={l.map((y, i) => [y.id, `${y.nama || `Hitungan ${i + 1}`} ${num(y.n)}`] as const)} />}
    <button type="button" className="ketuk-besar" aria-label="Tambah satu" onClick={tambah}><b data-testid="hitungan">{num(dalam)}</b><span>{x.target ? `dari ${x.target}${putaran ? `, putaran ke-${putaran + (dalam === x.target ? 0 : 1)}` : ''}` : 'Ketuk untuk menambah'}</span></button>
    <div className="aksi"><Btn ikon={Minus} disabled={!x.n} onClick={() => ubah(o => ({ n: Math.max(0, o.n - 1) }))}>Kurangi</Btn><Btn ikon={ArrowCounterClockwise} disabled={!x.n} onClick={() => { const n = x.n; ubah({ n: 0 }); terhapus('Kembali ke nol', () => setL(o => o.map(y => (y.id === x.id ? { ...y, n } : y)))) }}>Nol</Btn></div>
    <div className="kotak"><Pilih label="Bergetar tiap" value={x.target} on={target => ubah({ target })} opsi={[[0, 'Tidak'], [10, '10'], [33, '33'], [99, '99'], [100, '100']]} /><Kolom label="Nama hitungan"><Teks value={x.nama} on={nama => ubah({ nama })} placeholder="Tasbih, pengunjung, stok karung" maxLength={30} /></Kolom>
      <div className="aksi"><Btn ikon={Plus} onClick={() => { const id = uid(); setL(o => [...o, { id, nama: '', n: 0, target: 0 }]); setPilih(id) }}>Hitungan lain</Btn>{l.length > 1 && <IkonBtn ikon={X} label="Hapus hitungan ini" onClick={() => { const s = l; setL(o => o.filter(y => y.id !== x.id)); terhapus('Hitungan dihapus', () => setL(s)) }} />}</div></div></>
}
