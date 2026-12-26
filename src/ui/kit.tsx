import { isValidElement, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Check, DownloadSimple, FileAudio, FilePdf, FileText, FilmStrip, Minus, Plus, ShareNetwork, UploadSimple, Warning, X, Info } from '@phosphor-icons/react'
import { ambilTitipan, bagikan, bisaBagikan, jenis, simpan, titip, type Berkas, type Jenis } from '../lib/files'
import { bytes, num } from '../lib/format'
import { alatPenerima } from '../catalog'
import { pergi } from '../lib/router'
import { kabar } from './dialog'

export type Ikon = React.ComponentType<{ size?: number | string; weight?: 'regular' | 'bold' | 'fill' | 'duotone' }>

export function Btn({ ikon: I, children, jenis = '', kecil, penuh, ...p }: { ikon?: Ikon; jenis?: '' | 'utama' | 'bahaya' | 'polos'; kecil?: boolean; penuh?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={`btn ${jenis} ${kecil ? 'kecil' : ''} ${penuh ? 'penuh' : ''} ${p.className ?? ''}`}>{I && <I size={kecil ? 18 : 20} weight="bold" />}{children}</button>
}
/** Harus ditahan sebentar, untuk tindakan yang tidak boleh terpicu sentuhan tak sengaja di saku. Papan ketik dan pembaca layar cukup menekan sekali. */
export function BtnTahan({ on, children, lama = 900, ...p }: { on: () => void; lama?: number } & Omit<Parameters<typeof Btn>[0], 'onClick'>) {
  const [t, setT] = useState(false), id = useRef<ReturnType<typeof setTimeout>>(undefined), jadi = useRef(false)
  const lepas = () => { clearTimeout(id.current); setT(false) }; useEffect(() => () => clearTimeout(id.current), [])
  return <Btn {...p} className={'tahan' + (t ? ' ditahan' : '')} style={{ ...p.style, '--lama': lama + 'ms' } as React.CSSProperties} onContextMenu={e => e.preventDefault()} onPointerDown={() => { jadi.current = false; setT(true); clearTimeout(id.current); id.current = setTimeout(() => { jadi.current = true; setT(false); on() }, lama) }} onPointerUp={lepas} onPointerLeave={lepas} onPointerCancel={lepas}
    onClick={e => { if (e.detail === 0 && !jadi.current) on(); else if (!jadi.current) kabar('Tahan tombolnya sebentar.') }}>{children}</Btn>
}
export function IkonBtn({ ikon: I, label, ...p }: { ikon: Ikon; label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={'ikon-btn ' + (p.className ?? '')} aria-label={label} title={label}><I size={20} weight="bold" /></button>
}

export function Kolom({ label, hint, children, baris }: { label: string; hint?: ReactNode; children: ReactNode; baris?: boolean }) {
  // <label> meneruskan ketukan ke tombol pertama di dalamnya. Untuk tombol − dan + itu berarti mengetuk nama mengurangi nilainya.
  const T = isValidElement(children) && (children.type === Langkah || children.type === Pilih) ? 'div' : 'label'
  return <T className={'kolom' + (baris ? ' sebaris' : '')}><span className="lbl">{label}</span>{children}{hint && <span className="hint">{hint}</span>}</T>
}
export const Teks = ({ on, ...p }: { on: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>) => <input className="isian" autoComplete="off" {...p} onChange={e => on(e.target.value)} />
export const Area = ({ on, ...p }: { on: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'>) => <textarea className="isian" rows={4} {...p} onChange={e => on(e.target.value)} />
/** Menerima tempelan "1.500.000,00" dan "1,500,000.00": sennya dibuang, bukan dianggap ratusan. */
export const bacaRupiah = (s: string) => Math.min(1e13, Number(s.trim().replace(/,\d{1,2}$/, '').replace(/(,\d{3})\.\d{1,2}$/, '$1').replace(/\D/g, '')) || 0)
/** ribuan: "1.500" berarti seribu lima ratus (jumlah barang, piksel), bukan satu setengah. */
/** "1.500" jadi 1500 hanya kalau ribuan. Kalau titik dan koma dipakai bersama atau berulang, yang paling kanan dan cuma sekali itulah tanda desimal. */
export const bacaAngka = (s: string, ribuan = false) => {
  const titik = s.split('.').length - 1, koma = s.split(',').length - 1, d = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))
  if (titik + koma > 1) { const ulang = (s[d] === '.' ? titik : koma) > 1; return Number(ulang ? s.replace(/[.,]/g, '') : `${s.slice(0, d).replace(/[.,]/g, '')}.${s.slice(d + 1)}`) || 0 }
  if (ribuan && /^\d{1,3}\.\d{3}$/.test(s)) return Number(s.replace('.', ''))
  return Number(s.replace(',', '.')) || 0
}
/** Input rupiah: titik ribuan muncul saat mengetik, nilai yang disimpan tetap angka. */
export function Uang({ value, on, awalan = 'Rp', ...p }: { value: number; on: (v: number) => void; awalan?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  return <span className="uang"><i>{awalan}</i><input className="isian" inputMode="numeric" autoComplete="off" placeholder="0" {...p} value={value ? num(value) : ''} onChange={e => on(bacaRupiah(e.target.value))} /></span>
}
/** Angka desimal yang menerima koma maupun titik. */
export function Desimal({ value, on, akhiran, ribuan, kosong, minus, ...p }: { value: number | undefined; on: (v: number) => void; akhiran?: string; ribuan?: boolean; /** Boleh di bawah nol. */ minus?: boolean; /** Dipanggil saat isinya dihapus, kalau kosong berbeda artinya dengan nol. */ kosong?: () => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const teks = value === undefined ? '' : String(value).replace('.', ','), [t, setT] = useState(teks), baca = (s: string) => (minus && s[0] === '-' ? -1 : 1) * bacaAngka(s.replace('-', ''), ribuan)
  useEffect(() => { if (value === undefined ? t : !t && kosong || baca(t) !== value) setT(teks) }, [value]) // eslint-disable-line
  return <span className="uang akhir"><input className="isian" inputMode={minus ? 'text' : 'decimal'} autoComplete="off" {...p} value={t} onChange={e => { const s = e.target.value, v = (minus && /^\s*[-−]/.test(s) ? '-' : '') + s.replace(/[^\d.,]/g, ''); setT(v); if (!v && kosong) kosong(); else on(baca(v)) }} />{akhiran && <i>{akhiran}</i>}</span>
}
export function Langkah({ value, on, min = 0, max = 999, step = 1, akhiran = '', label }: { value: number; on: (v: number) => void; min?: number; max?: number; step?: number; akhiran?: string; label: string }) {
  const jepit = (v: number) => on(Math.min(max, Math.max(min, v)))
  return <span className="langkah" role="group" aria-label={label}>
    <button type="button" aria-label={`Kurangi ${label}`} disabled={value <= min} onClick={e => { e.preventDefault(); jepit(value - step) }}><Minus weight="bold" /></button>
    <output>{num(value, 1)}{akhiran}</output>
    <button type="button" aria-label={`Tambah ${label}`} disabled={value >= max} onClick={e => { e.preventDefault(); jepit(value + step) }}><Plus weight="bold" /></button>
  </span>
}
export function Pilih<T extends string | number>({ opsi, value, on, label, berjudul }: { opsi: readonly (readonly [T, ReactNode])[]; value: T; on: (v: T) => void; label: string; /** Judul sudah tertulis di atasnya. */ berjudul?: boolean }) {
  const isi = <div className={'pilih' + (opsi.length > 3 ? ' banyak' : '')} role="radiogroup" aria-label={label}>{opsi.map(([v, t]) => <button type="button" role="radio" aria-checked={v === value} key={v} onClick={() => on(v)}>{t}</button>)}</div>
  return berjudul ? isi : <div className="kolom"><span className="lbl" aria-hidden>{label}</span>{isi}</div>
}
export function Saklar({ label, hint, value, on }: { label: string; hint?: string; value: boolean; on: (v: boolean) => void }) {
  return <label className="saklar"><span><b>{label}</b>{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={value} onChange={e => on(e.target.checked)} /></label>
}
export function Geser({ label, value, on, min, max, step = 1, tampil }: { label: string; value: number; on: (v: number) => void; min: number; max: number; step?: number; tampil?: string }) {
  return <label className="kolom"><span className="lbl geser-lbl">{label}<output>{tampil ?? num(value, 2)}</output></span><input type="range" min={min} max={max} step={step} value={value} onChange={e => on(Number(e.target.value))} style={{ '--p': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} /></label>
}
export function Kosong({ ikon: I, judul, children, aksi }: { ikon: Ikon; judul: string; children?: ReactNode; aksi?: ReactNode }) {
  return <div className="kosong"><I size={40} weight="duotone" /><b>{judul}</b><p>{children}</p>{aksi}</div>
}
export function Catatan({ children, awas }: { children: ReactNode; awas?: boolean }) {
  return <div className={'catatan' + (awas ? ' awas' : '')}>{awas ? <Warning size={20} weight="fill" /> : <Info size={20} weight="bold" />}<div>{children}</div></div>
}

export function Lembar({ buka, tutup, judul, children }: { buka: boolean; tutup: () => void; judul: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId()
  useEffect(() => { const d = ref.current; if (buka && d && !d.open) d.showModal(); if (!buka && d?.open) d.close(); return () => { if (d?.open) d.close() } }, [buka])
  if (!buka) return null
  return <dialog ref={ref} className="lembar" aria-labelledby={id} onCancel={e => { e.preventDefault(); tutup() }} onClick={e => { if (e.target === ref.current) tutup() }}>
    <div className="lembar-isi"><header><h2 id={id}>{judul}</h2><IkonBtn ikon={X} label="Tutup" onClick={tutup} /></header>{children}</div>
  </dialog>
}

const TERIMA: Record<Jenis, string> = { pdf: 'application/pdf,.pdf', gambar: 'image/*,.heic,.heif', audio: 'audio/*', video: 'video/*', lain: '*/*' }
const SEBUT: Record<Jenis, string> = { pdf: 'PDF', gambar: 'foto', audio: 'audio', video: 'video', lain: 'berkas' }
export function AmbilBerkas({ terima, banyak, on, label, kamera, ringkas, titipan }: { terima: Jenis[]; banyak?: boolean; on: (f: File[]) => void; label?: string; kamera?: boolean; ringkas?: boolean; /** Tombol kecil yang tetap menerima berkas kiriman dari menu Bagikan. */ titipan?: boolean }) {
  const inp = useRef<HTMLInputElement>(null), cam = useRef<HTMLInputElement>(null), [seret, setSeret] = useState(false), sekali = useRef(false)
  const masuk = (fs: File[]) => {
    const ok = fs.filter(f => terima.includes('lain') || terima.includes(jenis(f)))
    if (ok.length < fs.length) kabar(`${fs.length - ok.length} berkas dilewati. Alat ini menerima ${terima.map(t => SEBUT[t]).join(' dan ')}.`, true)
    if (ok.length) on(banyak ? ok : ok.slice(0, 1))
  }
  useEffect(() => { if (sekali.current || (ringkas && !titipan)) return; sekali.current = true; const t = ambilTitipan(); if (t) masuk(t) }, []) // eslint-disable-line
  const teks = label ?? `Pilih ${terima.map(t => SEBUT[t]).join(' atau ')}`
  const input = <><input ref={inp} hidden type="file" data-testid="berkas" accept={terima.map(t => TERIMA[t]).join(',')} multiple={banyak} onChange={e => { masuk([...(e.target.files ?? [])]); e.target.value = '' }} />
    {kamera && <input ref={cam} hidden type="file" accept="image/*" capture="environment" onChange={e => { masuk([...(e.target.files ?? [])]); e.target.value = '' }} />}</>
  if (ringkas) return <div className="aksi kiri">{input}<Btn kecil ikon={Plus} onClick={() => inp.current?.click()}>{teks}</Btn>{kamera && <Btn kecil onClick={() => cam.current?.click()}>Kamera</Btn>}</div>
  return <div className={'ambil' + (seret ? ' seret' : '')} onDragOver={e => { e.preventDefault(); setSeret(true) }} onDragLeave={() => setSeret(false)} onDrop={e => { e.preventDefault(); setSeret(false); masuk([...e.dataTransfer.files]) }}>
    {input}
    <button type="button" className="ambil-utama" onClick={() => inp.current?.click()}><UploadSimple size={30} weight="bold" /><b>{teks}</b><small>{banyak ? 'Bisa beberapa sekaligus. ' : ''}Tidak diunggah ke mana pun.</small></button>
    {kamera && <Btn penuh onClick={() => cam.current?.click()}>Buka kamera</Btn>}
  </div>
}

function Pratinjau({ b }: { b: Berkas }) {
  const [u, setU] = useState(''), j = jenis(b)
  useEffect(() => { if (j !== 'gambar') return; const x = URL.createObjectURL(b.blob); setU(x); return () => URL.revokeObjectURL(x) }, [b, j])
  if (u) return <img src={u} alt="" className="mini-kotak" />
  const I = { pdf: FilePdf, audio: FileAudio, video: FilmStrip, lain: FileText, gambar: FileText }[j]
  return <span className="mini-ikon"><I size={26} weight="duotone" /></span>
}
export function Hasil({ files, info, dari }: { files: Berkas[]; info?: ReactNode; dari?: string }) {
  const [s, setS] = useState(false), ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [files])
  if (!files.length) return null
  const lanjut = alatPenerima(jenis(files[0]), dari), tot = files.reduce((a, f) => a + f.blob.size, 0)
  const jalankan = async (f: () => Promise<unknown>) => { setS(true); try { const r = await f(); if (typeof r === 'string') kabar(r) } catch (e) { kabar((e as Error).message, true) } finally { setS(false) } }
  return <section className="hasil" ref={ref} data-testid="hasil" data-ukuran={tot} data-jumlah={files.length}>
    <header><Check size={20} weight="bold" /><b>{files.length > 1 ? `${files.length} berkas jadi` : 'Selesai'}</b><span>{bytes(tot)}</span></header>
    {info && <div className="hasil-info">{info}</div>}
    <ul>{files.slice(0, 6).map((f, i) => <li key={i}><Pratinjau b={f} /><span><b>{f.name}</b><small>{bytes(f.blob.size)}</small></span></li>)}</ul>
    {files.length > 6 && <p className="redup">dan {files.length - 6} lainnya</p>}
    <div className="aksi"><Btn jenis="utama" ikon={DownloadSimple} disabled={s} onClick={() => jalankan(() => simpan(files))}>Simpan</Btn>{bisaBagikan(files) && <Btn ikon={ShareNetwork} disabled={s} onClick={() => jalankan(() => bagikan(files))}>Bagikan</Btn>}</div>
    {lanjut.length > 0 && <div className="lanjut"><span>Lanjutkan ke</span><div className="gulir">{lanjut.map(a => <button type="button" key={a.id} onClick={() => { titip(files); pergi('alat/' + a.id) }}>{a.nama}<ArrowRight weight="bold" /></button>)}</div></div>}
  </section>
}

export function useKerja() {
  const [st, setSt] = useState<{ label: string; p: number | null } | null>(null)
  const jalan = async (label: string, f: (maju: (p: number, l?: string) => void) => Promise<void>) => {
    setSt({ label, p: null })
    await new Promise(r => setTimeout(r, 30)) // beri kesempatan layar menampilkan status sebelum kerja berat
    try { await f((p, l) => setSt({ label: l ?? label, p })) } catch (e) { if ((e as Error).message !== 'Dibatalkan') { console.error(e); kabar((e as Error).message || 'Gagal. Coba lagi.', true) } } finally { setSt(null) }
  }
  const bar = st && <div className="kerja" role="status"><span>{st.label}{st.p !== null && <b>{Math.round(st.p * 100)}%</b>}</span><i className={st.p === null ? 'jalan' : ''} style={{ '--p': `${(st.p ?? 0) * 100}%` } as React.CSSProperties} /></div>
  return { sibuk: !!st, jalan, bar }
}

/** Menampilkan canvas yang sudah jadi. */
export function Kanvas({ c, className = '', ...p }: { c: HTMLCanvasElement } & React.HTMLAttributes<HTMLCanvasElement>) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const k = ref.current!; k.width = c.width; k.height = c.height; k.getContext('2d')!.drawImage(c, 0, 0) }, [c])
  return <canvas ref={ref} className={className} {...p} />
}
/** Waktu berjalan: tiap digit selebar tetap supaya tidak bergoyang. */
export const Jam = ({ t }: { t: string }) => <span className="jam" role="timer" aria-label={t}>{[...t].map((c, i) => (/\d/.test(c) ? <i key={i}>{c}</i> : c))}</span>
/** Angka panjang mendapat baris penuh supaya tidak terpotong di tengah. */
/** Rincian yang jarang dibuka. Tertutup dulu supaya layar pertama hanya berisi yang dibutuhkan. */
export const Lipat = ({ judul, children }: { judul: string; children: ReactNode }) => <details className="kotak lipat"><summary><h2>{judul}</h2></summary>{children}</details>
export const Angka2 = ({ data }: { data: (readonly [string, ReactNode, string?])[] }) => <dl className="angka">{data.map(([k, v, c]) => <div key={k} className={[c, typeof v === 'string' && v.length > 13 ? 'lebar' : ''].join(' ')} style={c === 'besar' && typeof v === 'string' && v.length > 15 ? { '--uk': `${Math.floor(560 / v.length)}px` } as React.CSSProperties : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
