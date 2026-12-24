let ctx: AudioContext | null = null
export function audioCtx() { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); return ctx }
export function bip(freq = 880, dur = .12, vol = .4, when = 0) {
  const c = audioCtx(), t = when || c.currentTime, o = c.createOscillator(), g = c.createGain()
  o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02)
}
export const lonceng = () => { const t = audioCtx().currentTime; [660, 880, 1320].forEach((f, i) => bip(f, .9, .25, t + i * .18)) }

export function wav(ch: Float32Array[], rate: number) {
  const n = ch[0].length, k = ch.length, b = new DataView(new ArrayBuffer(44 + n * k * 2)), s = (o: number, t: string) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)))
  s(0, 'RIFF'); b.setUint32(4, 36 + n * k * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, k, true)
  b.setUint32(24, rate, true); b.setUint32(28, rate * k * 2, true); b.setUint16(32, k * 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * k * 2, true)
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < k; c++, o += 2) { const v = Math.max(-1, Math.min(1, ch[c][i])); b.setInt16(o, v < 0 ? v * 32768 : v * 32767, true) }
  return new Blob([b.buffer], { type: 'audio/wav' })
}

/* ---- Suara latar: disintesis, bukan rekaman. 48 detik, ujungnya dilebur supaya putarannya tak terdengar. ---- */
export const SUARA = { hujan: 'Hujan', ombak: 'Ombak', angin: 'Angin', api: 'Api unggun', sungai: 'Sungai', kipas: 'Kipas', cokelat: 'Derau cokelat', merahmuda: 'Derau merah muda', putih: 'Derau putih' } as const
export type NamaSuara = keyof typeof SUARA
export const RATE = 24000
const cacheSuara = new Map<NamaSuara, Float32Array>()
export function sintesis(nama: NamaSuara, det = 48): Float32Array {
  const hit = cacheSuara.get(nama); if (hit) return hit
  const N = RATE * det, X = RATE * 3, M = N + X, o = new Float32Array(M)
  let seed = 1; for (const c of nama) seed = (seed * 31 + c.charCodeAt(0)) >>> 0
  const r = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) / 2147483648) - 1 }
  const lp = (fc: number) => { const a = 1 - Math.exp((-2 * Math.PI * fc) / RATE); let y = 0; return (x: number) => (y += a * (x - y)) }
  const pink = () => { let a = 0, b = 0, c = 0; return () => { const w = r(); a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; return (a + b + c + w * .1848) * .18 } }
  const pelan = (lo: number, hi: number) => { let v = Math.abs(r()), t = Math.abs(r()), i = 0, n = 1; return () => { if (i++ >= n) { v = t; t = Math.abs(r()); n = RATE * (lo + (hi - lo) * Math.abs(r())); i = 0 } const u = i / n; return v + (t - v) * u * u * (3 - 2 * u) } }
  if (nama === 'putih') for (let i = 0; i < M; i++) o[i] = r() * .35
  if (nama === 'merahmuda') { const p = pink(); for (let i = 0; i < M; i++) o[i] = p() }
  if (nama === 'cokelat') { let b = 0; for (let i = 0; i < M; i++) { b = (b + .02 * r()) / 1.02; o[i] = b * 3 } }
  if (nama === 'kipas') { const p = pink(), l = lp(700); for (let i = 0; i < M; i++) o[i] = l(p()) * 1.1 + Math.sin(i * 2 * Math.PI * 118 / RATE) * .018 * (1 + .3 * Math.sin(i * 2 * Math.PI * 7 / RATE)) }
  if (nama === 'angin') { const p = pink(), g = pelan(2, 7), f = pelan(1, 5); let y = 0, z = 0; for (let i = 0; i < M; i++) { const a = .015 + .09 * f(); y += a * (p() - y); z += a * (y - z); o[i] = z * (1 + 3.4 * g()) } }
  if (nama === 'ombak') { const p = pink(), l = lp(500), h = lp(3800); for (let i = 0; i < M; i++) { const t = i / RATE, s = ((t / 9.6) % 1), e = s < .35 ? (s / .35) ** 2 : ((1 - s) / .65) ** 1.6, n = p(); o[i] = l(n) * (.5 + .9 * e) + h(n) * e * .75 } }
  if (nama === 'hujan') { const p = pink(), l = lp(900), g = pelan(3, 9); const d = new Float32Array(M); for (let k = 0; k < det * 260; k++) { const at = Math.floor(Math.abs(r()) * (M - 900)), f = 1400 + 4200 * Math.abs(r()), a = .02 + .13 * Math.abs(r()) ** 4; for (let i = 0; i < 420; i++) d[at + i] += Math.sin(i * 2 * Math.PI * f / RATE) * a * Math.exp(-i / 60) } for (let i = 0; i < M; i++) { const n = p(); o[i] = (n - l(n)) * (.55 + .3 * g()) + d[i] } }
  if (nama === 'sungai') { const p = pink(), a = lp(1600), b = lp(280); const d = new Float32Array(M); for (let k = 0; k < det * 70; k++) { const at = Math.floor(Math.abs(r()) * (M - 3000)), f0 = 350 + 900 * Math.abs(r()), v = .015 + .05 * Math.abs(r()); let ph = 0; for (let i = 0; i < 2200; i++) { ph += (2 * Math.PI * (f0 + i * .22)) / RATE; d[at + i] += Math.sin(ph) * v * Math.sin((Math.PI * i) / 2200) } } for (let i = 0; i < M; i++) { const n = p(); o[i] = (a(n) - b(n)) * .9 + d[i] } }
  if (nama === 'api') { const p = pink(), l = lp(260), g = pelan(.3, 1.4); const d = new Float32Array(M); for (let k = 0; k < det * 9; k++) { const at = Math.floor(Math.abs(r()) * (M - 2500)), a = .1 + .55 * Math.abs(r()) ** 3, dc = 25 + 160 * Math.abs(r()); for (let i = 0; i < 1400; i++) d[at + i] += r() * a * Math.exp(-i / dc) } for (let i = 0; i < M; i++) o[i] = l(p()) * (1.3 + 1.2 * g()) + d[i] }
  const out = o.slice(0, N)
  for (let i = 0; i < X; i++) { const u = i / X; out[i] = o[i] * Math.sin((u * Math.PI) / 2) + o[N + i] * Math.cos((u * Math.PI) / 2) }
  let e = 0; for (const v of out) e += v * v
  const g = .12 / Math.sqrt(e / N); for (let i = 0; i < N; i++) out[i] *= g
  cacheSuara.set(nama, out)
  return out
}
export function campur(m: Partial<Record<NamaSuara, number>>) {
  const a = Object.entries(m).filter(([, v]) => v! > 0) as [NamaSuara, number][]
  const o = new Float32Array(RATE * 48)
  for (const [k, v] of a) { const s = sintesis(k); for (let i = 0; i < o.length; i++) o[i] += s[i] * v * v * 1.6 }
  for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i])
  return wav([o], RATE)
}

/* ---- Deteksi nada (McLeod / NSDF) ---- */
export function nada(buf: Float32Array, rate: number, min = 55): { hz: number; yakin: number } | null {
  const n = buf.length; let rms = 0; for (const v of buf) rms += v * v
  if (Math.sqrt(rms / n) < .006) return null
  const maxLag = Math.min(n >> 1, Math.floor(rate / min)), W = n - maxLag, nsdf = new Float32Array(maxLag)
  let m0 = 0; for (let i = 0; i < W; i++) m0 += buf[i] ** 2
  let m1 = m0
  for (let t = 0; t < maxLag; t++) { let ac = 0; for (let i = 0; i < W; i++) ac += buf[i] * buf[i + t]; nsdf[t] = (2 * ac) / (m0 + m1 || 1); m1 += buf[W + t] ** 2 - buf[t] ** 2 }
  const peaks: number[] = []; let t = 1
  while (t < maxLag && nsdf[t] > 0) t++
  while (t < maxLag) { while (t < maxLag && nsdf[t] <= 0) t++; let b = -1; while (t < maxLag && nsdf[t] > 0) { if (b < 0 || nsdf[t] > nsdf[b]) b = t; t++ } if (b > 0 && b < maxLag - 1) peaks.push(b) }
  if (!peaks.length) return null
  const top = Math.max(...peaks.map(p => nsdf[p])); if (top < .8) return null
  const p = peaks.find(p => nsdf[p] >= top * .9)!
  const [a, b, c] = [nsdf[p - 1], nsdf[p], nsdf[p + 1]], d = a - 2 * b + c
  return { hz: rate / (p + (d ? (a - c) / (2 * d) : 0)), yakin: top }
}
export const NAMA_NADA = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const midiHz = (m: number, a4 = 440) => a4 * 2 ** ((m - 69) / 12)
export const hzMidi = (hz: number, a4 = 440) => 69 + 12 * Math.log2(hz / a4)

export async function decode(f: Blob) {
  const buf = await f.arrayBuffer()
  try { return await audioCtx().decodeAudioData(buf) } catch { throw new Error('Suara di berkas ini tidak bisa dibaca. Coba MP3, M4A, WAV, atau MP4.') }
}
