import { keBlob, ubahUkuran } from './image'
import { filter } from './scan'

export interface Kata { t: string; x: number; y: number; w: number; h: number }
/** Mesin baca Tesseract. Letak kata dinyatakan sebagai bagian dari lebar dan tinggi gambar asal. */
export async function mesinBaca(bhs: string, maju?: (p: number) => void) {
  const { createWorker } = await import('tesseract.js'), v = new URL('./vendor/ocr/', document.baseURI).href
  const w = await createWorker(bhs.split('+'), 1, { workerPath: v + 'worker.min.js', corePath: v + 'core.wasm.js', langPath: v.slice(0, -1), gzip: false, logger: m => { if (m.status === 'recognizing text') maju?.(m.progress) } })
  return {
    async baca(asal: HTMLCanvasElement, letak = false) {
      const s = 1500 / Math.max(asal.width, asal.height), c = s > 1.15 ? ubahUkuran(asal, asal.width * s, asal.height * s) : asal, r = await w.recognize(await keBlob(filter(c, 'abu'), 'image/png'), {}, { text: true, blocks: letak })
      const kata: Kata[] = []
      for (const b of r.data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) for (const k of l.words) if (k.text.trim() && k.confidence > 25) kata.push({ t: k.text.trim(), x: k.bbox.x0 / c.width, y: l.bbox.y0 / c.height, w: (k.bbox.x1 - k.bbox.x0) / c.width, h: (l.bbox.y1 - l.bbox.y0) / c.height })
      return { teks: r.data.text.trim(), yakin: r.data.confidence, kata }
    },
    tutup: () => w.terminate(),
  }
}
