import { useEffect, useState } from 'react'
import { alatUntuk, cariAlat, warnaKat } from './catalog'
import { jenis, native, titip } from './lib/files'
import { Hp, ambilBerkasLokal } from './lib/hp'
import { pergi } from './lib/router'
import { bytes } from './lib/format'
import { Lembar } from './ui/kit'
import { kabar } from './ui/dialog'

/** Berkas dan pintasan yang datang dari luar aplikasi: menu Bagikan, dan tekan lama ikon Laci. */
export function Masuk() {
  const [f, setF] = useState<File[]>([])
  useEffect(() => {
    if (native) {
      const h = [
        Hp.addListener('pintasan', ({ alat }) => { if (cariAlat(alat)) pergi('alat/' + alat) }),
        Hp.addListener('bagikan', async ({ berkas, gagal, teks }) => {
          if (gagal) kabar(`${gagal} berkas tidak bisa dibaca.`, true)
          if (!berkas.length) { if (teks && !gagal) kabar('Laci menerima berkas, bukan tulisan atau tautan.', true); return }
          try { setF(await Promise.all(berkas.map(b => ambilBerkasLokal(b.path, b.nama, b.tipe)))) } catch { kabar('Berkasnya gagal dibuka. Coba bagikan sekali lagi.', true) }
        }),
      ]
      return () => h.forEach(p => p.then(x => x.remove()))
    }
    if (new URLSearchParams(location.search).has('bagikan')) (async () => {
      history.replaceState(null, '', location.pathname + location.hash)
      const c = await caches.open('laci-bagikan'), o: File[] = []
      for (const k of await c.keys()) { const r = await c.match(k); if (r) o.push(new File([await r.blob()], decodeURIComponent(r.headers.get('x-nama') ?? 'berkas'), { type: r.headers.get('content-type') ?? '' })); await c.delete(k) }
      setF(o); if (!o.length) kabar('Tidak ada berkas yang diterima.', true)
    })().catch(() => kabar('Berkasnya gagal dibuka. Coba bagikan sekali lagi.', true))
  }, [])
  const l = f.length ? alatUntuk([...new Set(f.map(jenis))]) : []
  return <Lembar buka={f.length > 0} tutup={() => setF([])} judul={f.length > 1 ? `${f.length} berkas diterima` : 'Berkas diterima'}>
    <p className="redup" style={{ overflowWrap: 'anywhere' }}>{f.length === 1 ? f[0].name + ', ' : 'Total '}{bytes(f.reduce((a, x) => a + x.size, 0))}. Mau diapakan?</p>
    {l.length ? <div className="daftar-alat">{l.map(a => <button type="button" key={a.id} className={'petak ' + warnaKat(a.kat)} onClick={() => { titip(f.map(x => ({ name: x.name, blob: x }))); setF([]); const r = 'alat/' + a.id; if (location.hash.endsWith(r)) { pergi('laci', true); setTimeout(() => pergi(r), 60) } else pergi(r) }}><span className="cip"><a.ikon size={22} weight="bold" /></span><span>{a.nama}<small>{a.singkat}</small></span></button>)}</div> : <p>{f.length > 1 ? 'Tidak ada alat yang menerima semua jenis berkas ini sekaligus. Bagikan satu jenis dulu.' : 'Belum ada alat untuk jenis berkas ini.'}</p>}
  </Lembar>
}
