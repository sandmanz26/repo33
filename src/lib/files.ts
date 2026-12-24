import { Capacitor } from '@capacitor/core'
import { bytes } from './format'

export interface Berkas { name: string; blob: Blob }
export const native = Capacitor.isNativePlatform()

export type Jenis = 'pdf' | 'gambar' | 'audio' | 'video' | 'lain'
export function jenis(f: { name: string; type?: string; blob?: Blob }): Jenis {
  const t = f.type || f.blob?.type || '', n = f.name.toLowerCase()
  if (t === 'application/pdf' || n.endsWith('.pdf')) return 'pdf'
  if (t.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/.test(n)) return 'gambar'
  if (t.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac|flac|opus)$/.test(n)) return 'audio'
  if (t.startsWith('video/') || /\.(mp4|mov|webm|mkv|3gp)$/.test(n)) return 'video'
  return 'lain'
}

export const namaDasar = (n: string) => n.replace(/\.[^.]+$/, '').slice(0, 80) || 'berkas'
const aman = (n: string) => n.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim() || 'berkas'

/** Berkas besar ditulis bertahap: satu string base64 utuh untuk video 200 MB akan membuat WebView kehabisan memori. */
async function tulisNative(b: Berkas, dir: 'CACHE' | 'DOCUMENTS', dipakai = new Set<string>()) {
  const { Filesystem, Directory } = await import('@capacitor/filesystem')
  const directory = dir === 'CACHE' ? Directory.Cache : Directory.Documents
  // Nama yang sudah ada diberi nomor, bukan ditimpa.
  const pangkal = dir === 'CACHE' ? 'bagikan/' : 'Laci/', nama = aman(b.name), ada = (path: string) => (dir === 'CACHE' ? Promise.resolve(false) : Filesystem.stat({ path, directory }).then(() => true, () => false))
  let path = pangkal + nama
  for (let i = 2; dipakai.has(path) || await ada(path); i++) path = pangkal + nama.replace(/(\.[^.]+)?$/, ` (${i})$1`)
  dipakai.add(path)
  const STEP = 3 * 512 * 1024
  const b64 = (blob: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => no(r.error); r.readAsDataURL(blob) })
  await Filesystem.writeFile({ path, directory, data: await b64(b.blob.slice(0, STEP)), recursive: true })
  for (let i = STEP; i < b.blob.size; i += STEP) await Filesystem.appendFile({ path, directory, data: await b64(b.blob.slice(i, i + STEP)) })
  return (await Filesystem.getUri({ path, directory })).uri
}

function unduh(b: Berkas) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(b.blob)
  a.download = aman(b.name)
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}

export async function simpan(files: Berkas[]): Promise<string> {
  if (native) {
    const d = new Set<string>(); for (const f of files) await tulisNative(f, 'DOCUMENTS', d)
    return `Tersimpan di Dokumen/Laci (${bytes(files.reduce((a, f) => a + f.blob.size, 0))})`
  }
  if (files.length > 1) { unduh({ name: 'laci.zip', blob: await zip(files) }); return 'Diunduh sebagai laci.zip' }
  unduh(files[0])
  return `${files[0].name} diunduh`
}

const toFile = (b: Berkas) => new File([b.blob], aman(b.name), { type: b.blob.type })
export const bisaBagikan = (files: Berkas[]) => native || !!navigator.canShare?.({ files: files.map(toFile) })

export async function bagikan(files: Berkas[]) {
  if (native) {
    const { Share } = await import('@capacitor/share')
    const uris: string[] = [], d = new Set<string>()
    for (const f of files) uris.push(await tulisNative(f, 'CACHE', d))
    await Share.share({ files: uris }).catch(() => {})
    return
  }
  await navigator.share({ files: files.map(toFile) }).catch(e => { if (e?.name !== 'AbortError') throw e })
}

export async function bagikanTeks(text: string): Promise<'dibagikan' | 'disalin'> {
  if (native) { const { Share } = await import('@capacitor/share'); await Share.share({ text }).catch(() => {}); return 'dibagikan' }
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text }).catch(() => {}); return 'dibagikan' }
  await navigator.clipboard.writeText(text)
  return 'disalin'
}

export async function zip(files: Berkas[]) {
  const { zipSync } = await import('fflate')
  const o: Record<string, [Uint8Array, { level: 0 }]> = {}
  for (const f of files) { let n = aman(f.name), i = 2; while (o[n]) n = aman(f.name).replace(/(\.[^.]+)?$/, `-${i++}$1`); o[n] = [new Uint8Array(await f.blob.arrayBuffer()), { level: 0 }] }
  return new Blob([zipSync(o) as BlobPart], { type: 'application/zip' })
}

/* Berkas hasil satu alat bisa langsung diteruskan ke alat lain tanpa simpan–buka ulang. */
let titipan: File[] | null = null
export const titip = (f: Berkas[]) => { titipan = f.map(toFile) }
export const adaTitipan = () => titipan !== null
export const ambilTitipan = () => { const t = titipan; titipan = null; return t }
