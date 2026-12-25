const VERSION = '__VERSION__'
const SHELL = "__SHELL__"
const ENGINES = "__ENGINES__"
const SHELL_CACHE = 'laci-shell-' + VERSION
const ENGINE_CACHE = 'laci-engine-1'
const BAGIKAN = 'laci-bagikan'
// Banyak server mengirim Vary: Origin. Tanpa ignoreVary, skrip yang sudah tersimpan dianggap tidak cocok dan layar jadi kosong saat offline.
const COCOK = { ignoreSearch: true, ignoreVary: true }

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    if (!Array.isArray(SHELL)) return
    const c = await caches.open(SHELL_CACHE)
    await c.addAll(['./', ...SHELL])
    self.skipWaiting()
  })())
})

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== SHELL_CACHE && k !== ENGINE_CACHE && k !== BAGIKAN) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  // Berkas dari menu Bagikan aplikasi lain. Disimpan sebentar di HP, lalu diambil halaman begitu terbuka. Tidak pernah sampai ke server.
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/bagikan')) {
    e.respondWith((async () => {
      const fs = (await e.request.formData()).getAll('berkas').filter(f => f instanceof File), c = await caches.open(BAGIKAN)
      for (const k of await c.keys()) await c.delete(k)
      await Promise.all(fs.map((f, i) => c.put('./bagikan/' + i, new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-nama': encodeURIComponent(f.name) } }))))
      return Response.redirect('./?bagikan', 303)
    })())
    return
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const engine = /\/(vendor|models)\//.test(url.pathname)
  e.respondWith((async () => {
    const hit = await caches.match(e.request, COCOK)
    if (hit) return hit
    if (e.request.mode === 'navigate') return (await caches.match('./', COCOK)) ?? fetch(e.request)
    const res = await fetch(e.request)
    if (engine && res.ok && res.status === 200) (await caches.open(ENGINE_CACHE)).put(e.request, res.clone())
    return res
  })())
})

// Pengaturan → "Siapkan semua untuk offline": unduh semua mesin sekaligus, laporkan kemajuannya.
self.addEventListener('message', e => {
  if (e.data !== 'engines' || !Array.isArray(ENGINES)) return
  const port = e.ports[0]
  e.waitUntil((async () => {
    const c = await caches.open(ENGINE_CACHE)
    let done = 0
    try {
      for (const u of ENGINES) {
        if (!(await c.match(u, COCOK))) await c.add(u)
        port.postMessage({ done: ++done, total: ENGINES.length })
      }
    } catch (err) { port.postMessage({ error: String(err) }) }
  })())
})
