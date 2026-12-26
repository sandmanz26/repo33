export interface Timer { id: string; nama: string; lama: number; /** sisa saat dijeda, milidetik */ sisa: number; akhir: number | null; /** sudah dibunyikan */ bunyi?: boolean }
export const sisaTimer = (t: Timer, kini = Date.now()) => (t.akhir ? t.akhir - kini : t.sisa)
