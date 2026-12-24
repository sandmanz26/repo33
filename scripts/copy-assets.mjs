// Menyalin mesin berat (WASM, data bahasa OCR, font PDF) dari node_modules ke public/vendor,
// supaya semuanya ikut terbungkus di aplikasi dan tidak pernah diambil dari CDN.
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const nm = p => join(root, 'node_modules', p)
const out = p => join(root, 'public/vendor', p)

// Data OCR tetap terkompres gzip tetapi namanya tanpa .gz: alat build Android membuka dan mengganti nama aset .gz.
// Tesseract mengenali gzip dari isinya, bukan dari namanya.
const copies = [
  ['onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', 'ort/ort-wasm-simd-threaded.wasm'],
  ['onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.mjs'],
  ['tesseract.js/dist/worker.min.js', 'ocr/worker.min.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'ocr/core.wasm.js'],
  ['@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz', 'ocr/ind.traineddata'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'ocr/eng.traineddata'],
  ['zxing-wasm/dist/reader/zxing_reader.wasm', 'zxing/zxing_reader.wasm'],
  ['pdfjs-dist/standard_fonts', 'pdf/standard_fonts'],
  ['pdfjs-dist/cmaps', 'pdf/cmaps'],
  ['pdfjs-dist/wasm', 'pdf/wasm'],
]

if (existsSync(nm('onnxruntime-web'))) {
  rmSync(out(''), { recursive: true, force: true })
  for (const [from, to] of copies) {
    mkdirSync(dirname(out(to)), { recursive: true })
    cpSync(nm(from), out(to), { recursive: true })
  }
  console.log(`Aset mesin disalin: ${copies.length} entri → public/vendor`)
}
