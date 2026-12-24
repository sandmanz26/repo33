import type { InferenceSession } from 'onnxruntime-web/wasm'
import { ctx2d, kanvas } from './image'

/* Model U²-Net-p (Apache-2.0, 4,5 MB) berjalan di perangkat lewat WebAssembly. */
let sesi: Promise<InferenceSession> | null = null
const pustaka = () => import('onnxruntime-web/wasm')
async function muat() {
  const ort = await pustaka(), base = new URL('./vendor/ort/', document.baseURI).href
  ort.env.wasm.wasmPaths = { wasm: base + 'ort-wasm-simd-threaded.wasm', mjs: base + 'ort-wasm-simd-threaded.mjs' }
  ort.env.wasm.numThreads = 1
  const r = await fetch(new URL('./models/u2netp.onnx', document.baseURI)); if (!r.ok) throw new Error('Mesin hapus latar belum terunduh. Sambungkan internet sekali saja.')
  return ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'] })
}

/** Mengembalikan canvas berisi masker (kanal alfa) seukuran gambar. */
export async function masker(src: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const ort = await pustaka(); sesi ??= muat().catch(e => { sesi = null; throw e })
  const s = await sesi, N = 320, k = kanvas(N, N), x = ctx2d(k, true); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, N, N)
  const d = x.getImageData(0, 0, N, N).data, t = new Float32Array(3 * N * N); let mx = 1
  for (let i = 0; i < d.length; i++) if (i % 4 !== 3 && d[i] > mx) mx = d[i]
  for (let i = 0; i < N * N; i++) { t[i] = (d[i * 4] / mx - .485) / .229; t[i + N * N] = (d[i * 4 + 1] / mx - .456) / .224; t[i + 2 * N * N] = (d[i * 4 + 2] / mx - .406) / .225 }
  const y = (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, N, N]) }))[s.outputNames[0]].data as Float32Array
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N * N; i++) { lo = Math.min(lo, y[i]); hi = Math.max(hi, y[i]) }
  const im = x.createImageData(N, N)
  for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(1, ((y[i] - lo) / (hi - lo || 1) - .22) / .6)); im.data[i * 4 + 3] = 255 * v * v * (3 - 2 * v) }
  x.putImageData(im, 0, 0)
  const o = kanvas(src.width, src.height), X = ctx2d(o); X.imageSmoothingQuality = 'high'; X.drawImage(k, 0, 0, o.width, o.height)
  return o
}

/** Piksel tepi masih tercampur warna latar lama. Warnanya ditarik dari bagian dalam objek supaya tidak ada garis tepi. */
export function potong(src: HTMLCanvasElement, mask: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width, h = src.height, R = Math.max(2, Math.round(Math.max(w, h) / 260))
  const inti = kanvas(w, h), I = ctx2d(inti); I.drawImage(mask, 0, 0); I.globalCompositeOperation = 'source-in'; I.drawImage(src, 0, 0)
  // Versi "melebar" dari isi objek: dipakai hanya di piksel semi-transparan.
  const lebar = kanvas(w, h), L = ctx2d(lebar, true)
  for (let a = 0; a < 8; a++) L.drawImage(inti, Math.round(Math.cos((a * Math.PI) / 4) * R), Math.round(Math.sin((a * Math.PI) / 4) * R))
  L.drawImage(inti, 0, 0)
  const out = kanvas(w, h), O = ctx2d(out, true); O.drawImage(src, 0, 0)
  const S = O.getImageData(0, 0, w, h), M = ctx2d(mask, true).getImageData(0, 0, w, h).data, F = L.getImageData(0, 0, w, h).data, d = S.data
  for (let i = 0; i < d.length; i += 4) { const a = M[i + 3]; d[i + 3] = a; if (a > 0 && a < 250 && F[i + 3] > 60) { const t = 1 - a / 255, m = .75 * t; for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - m) + F[i + k] * m } }
  O.putImageData(S, 0, 0)
  return out
}
