import { ambilMedia } from './media'
import { muatGambar, kanvas, ctx2d } from './image'
import { layarMenyala } from './notif'
/** Merangkai foto jadi video. Semua bingkai disamakan ke ukuran foto pertama. */
export async function jadiVideo(ks: string[], fps: number, maksSisi: number, maju: (p: number) => void, tahanAkhir = 0): Promise<{ blob: Blob; ext: string; w: number; h: number }> {
  const m = await import('mediabunny'); if (typeof VideoEncoder === 'undefined') throw new Error('Perangkat ini belum bisa membuat video. Perbarui Android System WebView atau Chrome.')
  const f0 = await ambilMedia(ks[0]); if (!f0) throw new Error('Foto pertama hilang dari penyimpanan.'); const a = await muatGambar(f0, maksSisi), w = Math.round(a.width / 2) * 2, h = Math.round(a.height / 2) * 2, bitrate = Math.min(14e6, Math.max(2e6, w * h * Math.max(10, fps) * .14))
  const codec = await m.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1', 'vp8'], { width: w, height: h, bitrate }); if (!codec) throw new Error('Perangkat ini tidak punya penyandi video yang cocok.')
  const webm = codec !== 'avc' && codec !== 'hevc', out = new m.Output({ format: webm ? new m.WebMOutputFormat() : new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new m.BufferTarget() }), c = kanvas(w, h), x = ctx2d(c), src = new m.CanvasSource(c, { codec, bitrate, keyFrameInterval: 2 }); out.addVideoTrack(src, { frameRate: fps }); await out.start(); await layarMenyala(true)
  try {
    let t = 0; for (const [i, k] of ks.entries()) { const b = i ? await ambilMedia(k) : f0; if (!b) continue; const g = i ? await muatGambar(b, maksSisi) : a, s = Math.max(w / g.width, h / g.height); x.drawImage(g, (w - g.width * s) / 2, (h - g.height * s) / 2, g.width * s, g.height * s); const d = 1 / fps + (i === ks.length - 1 ? tahanAkhir : 0); await src.add(t, d); t += d; maju((i + 1) / ks.length) }
    await out.finalize()
  } catch (e) { await out.cancel().catch(() => {}); throw e } finally { layarMenyala(false) }
  return { blob: new Blob([(out.target as InstanceType<typeof m.BufferTarget>).buffer!], { type: webm ? 'video/webm' : 'video/mp4' }), ext: webm ? 'webm' : 'mp4', w, h }
}
