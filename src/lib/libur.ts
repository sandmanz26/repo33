/* Hari libur nasional menurut SKB 3 Menteri: 2026 (No. 1497, 2, dan 5 Tahun 2025) dan 2027 (No. 1205, 3, dan 2 Tahun 2026).
   Cuti bersama sengaja tidak dimasukkan: di perusahaan swasta cuti bersama memotong cuti tahunan, bukan hari libur resmi untuk hitungan lembur. */
const L: Record<string, string> = {
  '2026-01-01': 'Tahun Baru', '2026-01-16': 'Isra Mikraj', '2026-02-17': 'Imlek', '2026-03-19': 'Nyepi', '2026-03-21': 'Idulfitri', '2026-03-22': 'Idulfitri', '2026-04-03': 'Wafat Yesus Kristus', '2026-04-05': 'Paskah', '2026-05-01': 'Hari Buruh', '2026-05-14': 'Kenaikan Yesus Kristus', '2026-05-27': 'Iduladha', '2026-05-31': 'Waisak', '2026-06-01': 'Hari Lahir Pancasila', '2026-06-16': 'Tahun Baru Islam', '2026-08-17': 'Hari Kemerdekaan', '2026-08-25': 'Maulid Nabi', '2026-12-25': 'Natal',
  '2027-01-01': 'Tahun Baru', '2027-01-05': 'Isra Mikraj', '2027-02-06': 'Imlek', '2027-03-08': 'Nyepi', '2027-03-10': 'Idulfitri', '2027-03-11': 'Idulfitri', '2027-03-26': 'Wafat Yesus Kristus', '2027-03-28': 'Paskah', '2027-05-01': 'Hari Buruh', '2027-05-06': 'Kenaikan Yesus Kristus', '2027-05-17': 'Iduladha', '2027-05-20': 'Waisak', '2027-06-01': 'Hari Lahir Pancasila', '2027-06-06': 'Tahun Baru Islam', '2027-08-15': 'Maulid Nabi', '2027-08-17': 'Hari Kemerdekaan', '2027-12-25': 'Natal', '2027-12-26': 'Isra Mikraj',
}
/** Yang tanggalnya sama setiap tahun tetap dikenali walau SKB tahun itu belum terbit. */
const TETAP: Record<string, string> = { '01-01': 'Tahun Baru', '05-01': 'Hari Buruh', '06-01': 'Hari Lahir Pancasila', '08-17': 'Hari Kemerdekaan', '12-25': 'Natal' }
export const tanggalMerah = (h: string): string | undefined => L[h] ?? TETAP[h.slice(5)]
/** Daftar libur keagamaan hanya ada untuk tahun yang SKB-nya sudah dimasukkan. */
export const adaDaftarLibur = (h: string) => /^202[67]/.test(h)
