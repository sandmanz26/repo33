const enc = new TextEncoder(), dec = new TextDecoder()
export const toB64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s) }
export const fromB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

export interface Sandi { v: 1; iter: number; salt: string; iv: string; ct: string }
export const ITER = 600_000

export async function turunkan(sandi: string, salt: Uint8Array, iter = ITER, bisaDiambil = false) {
  const base = await crypto.subtle.importKey('raw', enc.encode(sandi.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, bisaDiambil, ['encrypt', 'decrypt'])
}
/** Kunci mentah hanya diambil untuk dititipkan ke chip pengaman HP (sidik jari). */
export const kunciMentah = async (k: CryptoKey) => toB64(new Uint8Array(await crypto.subtle.exportKey('raw', k)))
export const dariMentah = (b: string) => crypto.subtle.importKey('raw', fromB64(b) as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt'])
export async function kunci(data: unknown, key: CryptoKey, salt: Uint8Array, iter = ITER): Promise<Sandi> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data)))
  return { v: 1, iter, salt: toB64(salt), iv: toB64(iv), ct: toB64(new Uint8Array(ct)) }
}
/** Melempar error bila kata sandi salah atau data berubah (AES-GCM memeriksa keasliannya). */
export async function buka<T>(s: Sandi, key: CryptoKey): Promise<T> {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(s.iv) as BufferSource }, key, fromB64(s.ct) as BufferSource)
  return JSON.parse(dec.decode(pt))
}
export const saltBaru = () => crypto.getRandomValues(new Uint8Array(16))

/** Angka acak tanpa bias modulo. */
export function acak(n: number) {
  const max = Math.floor(2 ** 32 / n) * n, b = new Uint32Array(1)
  do crypto.getRandomValues(b); while (b[0] >= max)
  return b[0] % n
}
const SET = { kecil: 'abcdefghijkmnopqrstuvwxyz', besar: 'ABCDEFGHJKLMNPQRSTUVWXYZ', angka: '23456789', simbol: '!@#$%^&*-_=+?' }
export function buatSandi(len: number, o: { besar: boolean; angka: boolean; simbol: boolean }) {
  const sets = [SET.kecil, ...(o.besar ? [SET.besar] : []), ...(o.angka ? [SET.angka] : []), ...(o.simbol ? [SET.simbol] : [])]
  const all = sets.join(''), out = sets.map(s => s[acak(s.length)])
  while (out.length < len) out.push(all[acak(all.length)])
  for (let i = out.length - 1; i > 0; i--) { const j = acak(i + 1); [out[i], out[j]] = [out[j], out[i]] }
  return out.slice(0, len).join('')
}
export const entropi = (len: number, o: { besar: boolean; angka: boolean; simbol: boolean }) =>
  Math.round(len * Math.log2(25 + (o.besar ? 24 : 0) + (o.angka ? 8 : 0) + (o.simbol ? 13 : 0)))

/* ---- TOTP (RFC 6238) ---- */
export function base32(s: string) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', out: number[] = []; let v = 0, bits = 0
  for (const c of s.toUpperCase().replace(/[\s=-]/g, '')) {
    const i = A.indexOf(c); if (i < 0) throw new Error('Kunci hanya boleh berisi huruf A–Z dan angka 2–7.')
    v = (v << 5) | i; bits += 5
    if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8 }
  }
  return new Uint8Array(out)
}
export interface Otp { id: string; layanan: string; akun: string; kunci: string; digit: number; periode: number; algo: 'SHA-1' | 'SHA-256' | 'SHA-512' }
export async function totp(o: Pick<Otp, 'kunci' | 'digit' | 'periode' | 'algo'>, now = Date.now()) {
  const c = Math.floor(now / 1000 / o.periode), msg = new DataView(new ArrayBuffer(8))
  msg.setUint32(0, Math.floor(c / 2 ** 32)); msg.setUint32(4, c >>> 0)
  const key = await crypto.subtle.importKey('raw', base32(o.kunci) as BufferSource, { name: 'HMAC', hash: o.algo }, false, ['sign'])
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg.buffer)), i = h.at(-1)! & 15
  const code = ((h[i] & 127) << 24) | (h[i + 1] << 16) | (h[i + 2] << 8) | h[i + 3]
  return String(code % 10 ** o.digit).padStart(o.digit, '0')
}
export function parseOtpauth(uri: string): Omit<Otp, 'id'> {
  const m = uri.trim().match(/^otpauth:\/\/totp\/([^?]*)\?(.*)$/i)
  if (!m) throw new Error(/^otpauth-migration:/i.test(uri) ? 'Ini QR ekspor Google Authenticator. Pakai QR asli dari situs layanannya.' : 'Bukan QR kode verifikasi (TOTP).')
  const label = decodeURIComponent(m[1]), q = new URLSearchParams(m[2]), [a, b] = label.includes(':') ? label.split(/:(.*)/) : ['', label]
  const algo = ({ SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512' } as const)[(q.get('algorithm') ?? 'SHA1').toUpperCase().replace('-', '') as 'SHA1'] ?? 'SHA-1'
  const kunci = (q.get('secret') ?? '').replace(/\s/g, '').toUpperCase()
  if (!kunci) throw new Error('QR ini tidak memuat kunci.')
  base32(kunci)
  return { layanan: q.get('issuer') || a || 'Tanpa nama', akun: b.trim(), kunci, digit: Math.min(8, Math.max(6, Number(q.get('digits')) || 6)), periode: Number(q.get('period')) || 30, algo }
}
