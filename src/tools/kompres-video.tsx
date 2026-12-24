import { useEffect, useRef, useState } from 'react'
import type { Conversion } from 'mediabunny'
import { AmbilBerkas, Btn, Catatan, Desimal, Hasil, Kolom, Pilih, Saklar, useKerja } from '../ui/kit'
import { namaDasar, type Berkas } from '../lib/files'
import { bytes, durasi, num } from '../lib/format'
import { layarMenyala } from '../lib/notif'

/** Bitrate dari target ukuran, disisakan 4% untuk pembungkus MP4. */
export const bitrateVideo = (targetByte: number, detik: number, audio: number) => Math.floor((targetByte * 8 * .96) / Math.max(.5, detik) - audio)
export default function KompresVideo() {
  const [f, setF] = useState<{ file: File; d: number; w: number; h: number } | null>(null), [mode, setMode] = useState('separuh'), [mb, setMb] = useState(5), [tinggi, setTinggi] = useState(0), [bisu, setBisu] = useState(false), [a, setA] = useState(0), [z, setZ] = useState(0), [h, setH] = useState<{ f: Berkas[]; ket: string } | null>(null), k = useKerja(), vid = useRef<HTMLVideoElement>(null), job = useRef<Conversion | null>(null)
  // Alamat videonya dibuat ulang tiap kali layar tampil, karena layar ini tetap hidup setelah ditinggal.
  const [url, setUrl] = useState(''); useEffect(() => { if (!f) return; const u = URL.createObjectURL(f.file); setUrl(u); return () => URL.revokeObjectURL(u) }, [f])
  if (typeof VideoEncoder === 'undefined') return <Catatan awas>Browser atau WebView di perangkat ini belum bisa mengolah video. Perbarui Android System WebView atau Chrome, atau pakai iOS 16.4 ke atas.</Catatan>
  if (!f) return k.bar ?? <AmbilBerkas terima={['video']} on={([file]) => k.jalan('Membuka video', async () => { const m = await import('mediabunny'), i = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS }), v = await i.getPrimaryVideoTrack().catch(() => null); if (!v) throw new Error('Video ini tidak bisa dibaca.'); const d = await i.computeDuration(); setF({ file, d, w: await v.getDisplayWidth(), h: await v.getDisplayHeight() }); setA(0); setZ(d); setH(null); const M = file.size / 1048576; setMode(M > 17 ? '16' : 'separuh'); setMb(Math.max(1, Math.round(M / 2))) })} />
  const D = z - a, asal = f.file.size * Math.min(1, D / f.d), pilihan = (['8', '16', '50', '100'] as const).filter(x => Number(x) * 1048576 < asal * .95), target = Math.min(asal * .9, mode === 'separuh' ? asal / 2 : (mode === 'isi' ? mb : Number(mode)) * 1048576), sisi = Math.min(f.w, f.h), ada = [2160, 1080, 720, 480, 360].filter(x => x <= sisi)
  const jalan = () => k.jalan('Mengompres video', async maju => {
    const m = await import('mediabunny'), aBit = bisu ? 0 : D > 600 ? 64_000 : 96_000, vBit = bitrateVideo(target, D, aBit); if (vBit < 60_000) throw new Error(`${durasi(D)} terlalu panjang untuk ${num(target / 1048576)} MB. Potong videonya atau naikkan ukurannya.`)
    // Bitrate kecil di resolusi besar hasilnya kotak-kotak, jadi resolusi otomatis diturunkan.
    const auto = vBit < 350_000 ? 360 : vBit < 900_000 ? 480 : vBit < 2_600_000 ? 720 : 1080, s = Math.min(1, (tinggi || auto) / sisi), w = Math.round((f.w * s) / 2) * 2, hh = Math.round((f.h * s) / 2) * 2
    const vc = await m.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1', 'vp8'], { width: w, height: hh, bitrate: vBit }); if (!vc) throw new Error('Perangkat ini tidak punya penyandi video yang cocok.')
    const webm = vc === 'vp9' || vc === 'vp8' || vc === 'av1', ac = bisu ? null : await m.getFirstEncodableAudioCodec(webm ? ['opus'] : ['aac', 'opus'], { bitrate: aBit })
    const out = new m.Output({ format: webm ? new m.WebMOutputFormat() : new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new m.BufferTarget() }), i = new m.Input({ source: new m.BlobSource(f.file), formats: m.ALL_FORMATS })
    const c = await m.Conversion.init({ input: i, output: out, tracks: 'primary', trim: { start: a, end: z }, video: { width: w, height: hh, fit: 'contain', codec: vc, bitrate: Math.min(vBit, 12_000_000), forceTranscode: true, keyFrameInterval: 5 }, audio: bisu ? { discard: true } : { ...(ac ? { codec: ac } : {}), bitrate: aBit, numberOfChannels: 2 } })
    if (!c.isValid) throw new Error('Format video ini belum didukung perangkatmu.'); job.current = c; c.onProgress = p => maju(p); await layarMenyala(true)
    try { await c.execute() } catch (e) { if (e instanceof m.ConversionCanceledError) throw new Error('Dibatalkan'); throw e } finally { job.current = null; layarMenyala(false) }
    const b = new Blob([(out.target as InstanceType<typeof m.BufferTarget>).buffer!], { type: webm ? 'video/webm' : 'video/mp4' }); if (b.size >= asal && b.size >= f.file.size * .98) throw new Error('Video ini sudah sangat padat, hasil kompresnya malah lebih besar. Pakai saja aslinya, atau turunkan resolusinya.')
    setH({ f: [{ name: `${namaDasar(f.file.name)}-kecil.${webm ? 'webm' : 'mp4'}`, blob: b }], ket: `${w} × ${hh}${!bisu && !ac ? ', tanpa suara karena perangkat ini tidak bisa menyandikannya' : ''}` })
  })
  const jadi = h?.f[0].blob.size ?? 0
  return <><div className="panggung" style={{ touchAction: 'auto', background: '#000' }}><video ref={vid} src={url || undefined} controls playsInline style={{ maxHeight: '46vh' }} /></div>
    <div className="kotak"><p className="redup">{f.w} × {f.h}, {durasi(f.d)}, {bytes(f.file.size)}</p><h2>Potong</h2><div className="aksi"><Btn onClick={() => { const t = vid.current!.currentTime; if (t < z) { setA(t); setH(null) } }}>Mulai di {durasi(a)}</Btn><Btn onClick={() => { const t = vid.current!.currentTime; if (t > a + .3) { setZ(t); setH(null) } }}>Selesai di {durasi(z)}</Btn></div><p className="hint">Putar video ke titik yang diinginkan, jeda, lalu ketuk tombolnya.</p></div>
    <div className="kotak"><h2>Ukuran akhir</h2><Pilih berjudul label="Ukuran akhir" value={mode} on={v => { setMode(v); setH(null) }} opsi={[['separuh', 'Separuhnya'], ...pilihan.map(x => [x, `≤ ${x} MB`] as const), ['isi', 'Isi sendiri']]} />{mode === 'isi' && mb * 1048576 >= asal && <p className="hint">Videonya sudah {bytes(asal)}, jadi akan dikecilkan sedikit saja.</p>}{mode === 'isi' && <Kolom label="Maksimal"><Desimal ribuan value={mb} on={v => { setMb(v); setH(null) }} akhiran="MB" /></Kolom>}
      <Pilih label="Resolusi" value={tinggi} on={v => { setTinggi(v); setH(null) }} opsi={[[0, 'Otomatis'], ...ada.map(x => [x, `${x}p`] as const)]} /><Saklar label="Buang suara" value={bisu} on={v => { setBisu(v); setH(null) }} /></div>
    {k.sibuk ? <>{k.bar}<Btn onClick={() => job.current?.cancel()}>Batalkan</Btn></> : <div className="aksi"><Btn jenis="utama" onClick={jalan}>Kompres video</Btn><Btn onClick={() => { setF(null); setH(null) }}>Video lain</Btn></div>}
    {h && <>{jadi > target * 1.02 && <Catatan awas>Sedikit di atas target. Turunkan resolusi atau potong videonya.</Catatan>}<Hasil files={h.f} dari="kompres-video" info={<>{bytes(f.file.size)} menjadi <b>{bytes(jadi)}</b>. {h.ket}.</>} />{h.f[0].name.endsWith('webm') && <Catatan>Perangkat ini hanya bisa membuat WebM. Sebagian aplikasi lama tidak bisa memutarnya.</Catatan>}</>}</>
}
