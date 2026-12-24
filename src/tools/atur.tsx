import { useState } from 'react'
import { ArrowClockwise, ArrowLeft, ArrowRight, Check, Trash } from '@phosphor-icons/react'
import { AmbilBerkas, Btn, Hasil, IkonBtn, Kanvas, Kolom, Teks, useKerja } from '../ui/kit'
import { SANDI_SAMA, bukaPdf, gambarHalaman, jadiPdf, muatPdf, PDFDocument, type Terbuka } from '../lib/pdf'
import { namaDasar, type Berkas } from '../lib/files'
import { putar } from '../lib/image'
import { kabar, terhapus } from '../ui/dialog'

interface Hlm { no: number; rot: number; c: HTMLCanvasElement }
/** "1-3, 7, 10-" → [1,2,3,7,10,11,…] */
export function rentang(s: string, n: number): number[] {
  const o = new Set<number>()
  for (const p of s.split(/[,;\s]+/).filter(Boolean)) { const m = p.match(/^(\d*)(-?)(\d*)$/); if (!m || (!m[1] && !m[3])) throw new Error(`“${p}” bukan nomor halaman. Contoh yang benar: 1-3, 7`); const a = Number(m[1] || 1), b = m[2] ? Number(m[3] || n) : a; for (let i = Math.max(1, Math.min(a, b)); i <= Math.min(n, Math.max(a, b)); i++) o.add(i) }
  return [...o]
}

export default function AturHalaman() {
  const [t, setT] = useState<Terbuka | null>(null), [h, setH] = useState<Hlm[]>([]), [pil, setPil] = useState<Set<number>>(new Set()), [r, setR] = useState(''), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const buka = ([f]: File[]) => k.jalan('Membuka PDF', async maju => { const t = await bukaPdf(f), o: Hlm[] = []; for (let i = 1; i <= t.view.numPages; i++) { o.push({ no: i, rot: 0, c: await gambarHalaman(t.view, i, 170) }); maju(i / t.view.numPages) } setT(t); setH(o) })
  if (!t) return k.bar ?? <AmbilBerkas terima={['pdf']} on={buka} />
  const ubah = (f: (o: Hlm[]) => Hlm[]) => { setH(f); setJadi([]) }
  const tukar = (d: number) => ubah(o => { const n = [...o], idx = n.map((x, i) => (pil.has(x.no) ? i : -1)).filter(i => i >= 0); if (d > 0) idx.reverse(); for (const i of idx) { const j = i + d; if (j < 0 || j >= n.length || pil.has(n[j].no)) continue;[n[i], n[j]] = [n[j], n[i]] } return n })
  const susun = async (list: Hlm[]) => { const src = await muatPdf(t), d = await PDFDocument.create(), ps = await d.copyPages(src, list.map(x => x.no - 1)); ps.forEach((p, i) => { p.setRotation({ type: 'degrees', angle: (p.getRotation().angle + list[i].rot * 90) % 360 } as never); d.addPage(p) }); return jadiPdf(d, t) }
  const dasar = namaDasar(t.name), pilih = h.filter(x => pil.has(x.no)), ada = pilih.length > 0
  return <>
    <div className="kotak"><p className="redup">Ketuk halaman untuk memilih. {ada ? `${pilih.length} dari ${h.length} dipilih.` : `${h.length} halaman.`}</p>
      <div className="dua"><Kolom label="Pilih lewat nomor"><Teks value={r} on={setR} placeholder="1-3, 7" inputMode="text" onKeyDown={e => { if (e.key === 'Enter') (e.currentTarget.closest('.dua')!.querySelector('button') as HTMLButtonElement).click() }} /></Kolom>
        <Btn onClick={() => { try { setPil(new Set(r.trim() ? rentang(r, t.view.numPages) : h.map(x => x.no))) } catch (e) { kabar((e as Error).message, true) } }}>{r.trim() ? 'Pilih' : 'Pilih semua'}</Btn></div>
      <div className="jala">{h.map((x, i) => <button type="button" key={x.no} className="hlm" aria-pressed={pil.has(x.no)} aria-label={`Halaman ${x.no}`} onClick={() => setPil(s => { const n = new Set(s); n.has(x.no) ? n.delete(x.no) : n.add(x.no); return n })}><Kanvas c={putar(x.c, x.rot)} /><span>{i + 1}{x.no !== i + 1 && ` (asal ${x.no})`}</span>{pil.has(x.no) && <span className="cek"><Check size={16} weight="bold" /></span>}</button>)}</div></div>
    <div className="alat-bawah">
      {ada && <div className="aksi kiri"><IkonBtn ikon={ArrowLeft} label="Geser ke depan" onClick={() => tukar(-1)} /><IkonBtn ikon={ArrowRight} label="Geser ke belakang" onClick={() => tukar(1)} /><IkonBtn ikon={ArrowClockwise} label="Putar" onClick={() => ubah(o => o.map(x => (pil.has(x.no) ? { ...x, rot: (x.rot + 1) % 4 } : x)))} />
        <IkonBtn ikon={Trash} label="Hapus halaman terpilih" onClick={() => { if (pilih.length === h.length) return kabar('Minimal satu halaman harus tersisa.', true); const dulu = h; ubah(o => o.filter(x => !pil.has(x.no))); setPil(new Set()); terhapus(`${pilih.length} halaman dihapus`, () => ubah(() => dulu)) }} /><Btn kecil onClick={() => setPil(new Set())}>Batal pilih</Btn></div>}
      {k.bar ?? <div className="aksi">{ada && <Btn jenis="utama" onClick={() => k.jalan('Mengambil halaman', async () => setJadi([{ name: `${dasar}-hal-${pilih.map(x => x.no).slice(0, 6).join('_')}.pdf`, blob: await susun(pilih) }]))}>Ambil {pilih.length} halaman</Btn>}
        <Btn jenis={ada ? '' : 'utama'} onClick={() => k.jalan('Menyimpan susunan', async () => setJadi([{ name: `${dasar}-diatur.pdf`, blob: await susun(h) }]))}>Simpan susunan</Btn>
        {!ada && h.length > 1 && <Btn onClick={() => k.jalan('Memisah tiap halaman', async maju => { const o: Berkas[] = []; for (const [i, x] of h.entries()) { o.push({ name: `${dasar}-${String(i + 1).padStart(2, '0')}.pdf`, blob: await susun([x]) }); maju((i + 1) / h.length) } setJadi(o) })}>Pisah semua</Btn>}</div>}
    </div>
    <Hasil files={jadi} dari="atur" info={t.sandi && SANDI_SAMA} />
  </>
}
