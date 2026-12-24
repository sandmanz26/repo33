import type { Kebiasaan, Log } from '../lib/diri'
/** Ketukan menambah satu; ketukan setelah target tercapai mengulang dari nol. */
export const catat = (o: Log, k: Kebiasaan, t: string): Log => { const v = o[k.id]?.[t] ?? 0, n = v >= k.target ? 0 : v + 1; return { ...o, [k.id]: { ...o[k.id], [t]: n } } }
