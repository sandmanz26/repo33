import { useState } from 'react'
import { CaretLeft, CaretRight, Trash } from '@phosphor-icons/react'
import { Btn, Lembar } from './kit'
import { useMedia } from '../lib/media'

export function Foto({ k, onClick, label = 'Lihat foto', tepat }: { k?: string; onClick?: () => void; label?: string; tepat?: boolean }) {
  const u = useMedia(k), im = u ? <img src={u} alt="" style={{ objectFit: tepat ? 'contain' : 'cover' }} /> : null
  return onClick ? <button type="button" className="foto-kecil" aria-label={label} onClick={onClick}>{im}</button> : <span className="foto-kecil">{im}</span>
}
function Besar({ k }: { k: string }) { const u = useMedia(k); return u ? <img src={u} alt="" style={{ width: '100%', borderRadius: 8, maxHeight: '64dvh', objectFit: 'contain', background: '#000' }} /> : null }
/** Deretan foto dengan tampilan penuh. */
export function Galeri({ ks, hapus, judul = 'Foto', ket }: { ks: string[]; hapus?: (k: string) => void; judul?: string; ket?: (i: number) => React.ReactNode }) {
  const [i, setI] = useState<number | null>(null)
  return <><div className="galeri">{ks.map((k, n) => <Foto key={k} k={k} onClick={() => setI(n)} label={`Lihat foto ${n + 1}`} />)}</div>
    <Lembar buka={i !== null && i < ks.length} tutup={() => setI(null)} judul={`${judul} ${(i ?? 0) + 1} dari ${ks.length}`}>{i !== null && ks[i] && <><Besar k={ks[i]} />{ket?.(i)}<div className="aksi"><Btn ikon={CaretLeft} disabled={!i} onClick={() => setI(i - 1)}>Sebelumnya</Btn><Btn ikon={CaretRight} disabled={i >= ks.length - 1} onClick={() => setI(i + 1)}>Berikutnya</Btn>{hapus && <Btn ikon={Trash} onClick={() => { hapus(ks[i]); setI(null) }}>Hapus</Btn>}</div></>}</Lembar></>
}
