// Merender ikon PNG dari public/icon.svg. Hanya perlu dijalankan kalau ikonnya berubah (butuh Playwright).
const { chromium } = require('playwright'), fs = require('fs')
;(async () => {
  const b = await chromium.launch(), svg = fs.readFileSync('public/icon.svg', 'utf8')
  const buat = async (n, px, skala, penuh, bg) => { const p = await b.newPage({ viewport: { width: px, height: px } }); const s = penuh ? svg.replace('rx="112"', 'rx="0"') : svg; await p.setContent(`<style>*{margin:0}body{background:${bg};width:${px}px;height:${px}px;display:grid;place-items:center;overflow:hidden}svg{width:${px * skala}px;height:${px * skala}px}</style>${s}`); await p.screenshot({ path: n, omitBackground: bg === 'transparent' }); await p.close() }
  await buat('public/icon-192.png', 192, 1, false, 'transparent'); await buat('public/icon-512.png', 512, 1, false, 'transparent'); await buat('public/icon-maskable.png', 512, .82, true, '#e9ebec')
  if (fs.existsSync('android/app/src/main/res')) for (const [d, l] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) { const r = `android/app/src/main/res/mipmap-${d}/`; await buat(r + 'ic_launcher.png', 48 * l, 1, false, 'transparent'); await buat(r + 'ic_launcher_round.png', 48 * l, .8, true, '#e9ebec'); await buat(r + 'ic_launcher_foreground.png', 108 * l, .62, true, '#e9ebec') }
  await b.close()
})()
