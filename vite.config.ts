import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'

/** Mengisi daftar berkas ke service worker setelah build, supaya aplikasi web jalan tanpa internet. */
function offline(): Plugin {
  return {
    name: 'laci-offline',
    apply: 'build',
    // onnxruntime ikut membawa salinan WASM 15 MB, padahal yang dipakai adalah yang di vendor/ort.
    generateBundle(_, bundle) { for (const n of Object.keys(bundle)) if (/ort-wasm.*\.wasm$/.test(n)) delete bundle[n] },
    closeBundle() {
      const dist = join(import.meta.dirname, 'dist')
      const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))
      const all = walk(dist).filter(f => !f.endsWith('sw.js')).map(f => ({ url: './' + relative(dist, f).replaceAll('\\', '/'), size: statSync(f).size }))
      const heavy = (u: string) => u.startsWith('./vendor/') || u.startsWith('./models/')
      const shell = all.filter(f => !heavy(f.url)).map(f => f.url)
      const engines = all.filter(f => heavy(f.url))
      const hash = createHash('sha1')
      for (const u of shell) hash.update(u).update(readFileSync(join(dist, u)))
      const sw = join(dist, 'sw.js')
      writeFileSync(sw, readFileSync(sw, 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace('"__SHELL__"', JSON.stringify(shell)).replace('"__ENGINES__"', JSON.stringify(engines.map(f => f.url))))
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), offline()],
  build: { target: 'es2022', chunkSizeWarningLimit: 3500, assetsInlineLimit: 0 },
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0])
