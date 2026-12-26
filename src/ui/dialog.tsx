import { useEffect, useRef, useState } from 'react'

type Pertanyaan = { judul: string; isi?: string; ya?: string; tidak?: string; bahaya?: boolean; input?: boolean; rahasia?: boolean; awal?: string; contoh?: string; selesai: (v: string | null) => void }
let buka: ((q: Pertanyaan) => void) | null = null
let toast: ((t: string, salah?: boolean, urung?: () => void) => void) | null = null

export const tanya = (q: Omit<Pertanyaan, 'selesai' | 'input'>) => new Promise<boolean>(r => buka?.({ ...q, selesai: v => r(v !== null) }))
export const mintaTeks = (q: Omit<Pertanyaan, 'selesai' | 'input'>) => new Promise<string | null>(r => buka?.({ ...q, input: true, selesai: r }))
/** Pesan yang muncul sebelum layarnya siap ditahan dulu, tidak dibuang. */
let tunda: [string, boolean] | null = null
export const kabar = (t: string, salah = false) => { if (toast) toast(t, salah); else tunda = [t, salah] }
/** Untuk hapus yang tidak perlu ditanya dulu: langsung hilang, tetapi bisa dibatalkan. */
export const terhapus = (t: string, urung: () => void) => toast?.(t, false, urung)

export function DialogHost() {
  const [q, setQ] = useState<Pertanyaan | null>(null), [v, setV] = useState(''), [t, setT] = useState<{ t: string; salah?: boolean; urung?: () => void; n: number } | null>(null)
  const ref = useRef<HTMLDialogElement>(null), host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    buka = q => { setV(q.awal ?? ''); setQ(q) }
    toast = (t, salah, urung) => setT({ t, salah, urung, n: Date.now() }); if (tunda) { toast(...tunda); tunda = null }
    return () => { buka = toast = null }
  }, [])
  useEffect(() => { if (q) ref.current?.showModal() }, [q])
  // Popover naik ke lapisan teratas, jadi pesan tetap terlihat walau ada lembar yang sedang terbuka.
  useEffect(() => { const h = host.current; if (!h?.showPopover) return; if (h.matches(':popover-open')) h.hidePopover(); if (t) { h.classList.toggle('di-atas', !!document.querySelector('dialog[open]')); h.showPopover() } }, [t])
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), t.salah || t.urung ? 6500 : 3200); return () => clearTimeout(id) }, [t])
  const tutup = (v: string | null) => { ref.current?.close(); q?.selesai(v); setQ(null) }
  return <>
    {q && <dialog ref={ref} className="tanya" onCancel={e => { e.preventDefault(); tutup(null) }} aria-labelledby="tanya-judul">
      <form onSubmit={e => { e.preventDefault(); if (!q.input || v) tutup(v) }}>
        <h2 id="tanya-judul">{q.judul}</h2>
        {q.isi && <p>{q.isi}</p>}
        {q.input && <input className="isian" autoFocus type={q.rahasia ? 'password' : 'text'} autoComplete="off" value={v} placeholder={q.contoh} onChange={e => setV(e.target.value)} aria-label={q.judul} />}
        <div className="aksi">
          <button type="button" className="btn" onClick={() => tutup(null)}>{q.tidak ?? 'Batal'}</button>
          <button type="submit" className={'btn ' + (q.bahaya ? 'bahaya' : 'utama')}>{q.ya ?? 'Oke'}</button>
        </div>
      </form>
    </dialog>}
    <div ref={host} popover="manual" className="toast-host" role="status" aria-live="polite">{t && <div key={t.n} className={'toast' + (t.salah ? ' salah' : '')}>{t.t}{t.urung && <button type="button" onClick={() => { t.urung!(); setT(null) }}>Urungkan</button>}</div>}</div>
  </>
}
export const salin = (s: string, apa = 'Teks') => navigator.clipboard.writeText(s).then(() => kabar(`${apa} disalin`), () => kabar('Tidak bisa menyalin.', true))
