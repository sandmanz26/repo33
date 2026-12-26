# Riset: apa yang orang bayar, dan kenapa sebagian besar tidak perlu server

Ini riset untuk 42 alat pertama. Riset untuk 22 alat khusus HP ada di [RISET-MOBILE.md](RISET-MOBILE.md). Tarif di alat Biaya listrik berlaku Oktober sampai Desember 2026, menurut [detik.com](https://www.detik.com/sulsel/berita/d-8780406/tarif-listrik-desember-2026-ini-harga-terbaru-per-kwh-semua-golongan) `P` dan [limapagi.id](https://www.limapagi.id/pemerintah-pertahankan-tarif-listrik-pln-hingga-desember-2026) `P`.

Dikerjakan Desember 2026. Harga berubah cepat dan berbeda per negara, jadi angka di sini adalah potret, bukan patokan.

**Keterangan mutu sumber:** `R` halaman resmi · `P` pihak ketiga (ulasan, agregator harga) · `V` ditulis pesaing atau penjual, jadi berkepentingan.

## Temuan utama

1. **Yang dijual sering kali bukan fitur, melainkan pembuka batas.** Splitwise membatasi jumlah catatan per hari, Habitify membatasi tiga kebiasaan, Invoice2go membatasi dua invoice sebulan, CamScanner memberi cap air.
2. **Hasil kerja sering disandera.** Zety membiarkan orang mengisi CV sampai selesai, lalu meminta masa coba berbayar untuk mengunduh. QR dinamis berhenti berfungsi setelah masa coba habis, padahal sudah dicetak.
3. **Data paling pribadi justru dipegang aplikasi gratis.** Flo berurusan dengan FTC (2021), putusan juri terhadap Meta (Agustus 2025), dan penyelesaian sekitar US$56 juta.
4. **Hampir semuanya bisa dikerjakan di HP.** WebCodecs, WASM, dan model kecil sudah cukup untuk kompres video, OCR, dan hapus latar.

## Harga yang dipakai di aplikasi

| Produk | Harga | Mutu | Sumber |
|---|---|---|---|
| CamScanner Premium | $4,99/bulan, $49,99/tahun | R | [App Store](https://apps.apple.com/us/app/-/id388624839) |
| iLovePDF Premium | $5/bulan bila tahunan ($60/tahun) | R | [ilovepdf.com/pricing](https://www.ilovepdf.com/pricing) |
| Smallpdf Pro | ±$10–15/bulan, sumber berbeda-beda | P | [Capterra](https://www.capterra.com/compare/172606-173963/Smallpdf-vs-iLovePDF) |
| remove.bg Lite | ±$9/bulan untuk 40 kredit | P | [CostBench](https://www.costbench.com/software/ai-design-tools/remove-bg/hidden-costs/), [Capterra](https://www.capterra.com/p/10014638/RemoveBG/pricing/) |
| Zety | masa coba 14 hari, lalu ±$25,95/4 minggu | P | [Enhancv](https://enhancv.com/blog/zety-review/) (pesaing); perpanjangan otomatis dikonfirmasi [Zety](https://zety.com/help-center/billing) |
| Invoice Simple Premium | $19,99–21,99/bulan | R | [invoicesimple.com/pricing](https://www.invoicesimple.com/pricing) |
| Splitwise Pro | ±$40–50/tahun | P | [Split Circle](https://split-circle-landing.pages.dev/en/blog/splitwise-free-vs-pro) (pesaing) |
| YNAB | $109/tahun | P | [FinCompareLab](https://www.fincomparelab.com/guides/ynab-pricing/) |
| Habitify Pro | $49,99/tahun, gratis maksimal 3 kebiasaan | P | [Toolradar](https://toolradar.com/tools/habitify/pricing) |
| AnkiMobile | $24,99 sekali bayar | R | [App Store](https://apps.apple.com/app/id373493387) |
| 1Password | $47,88/tahun sejak 27 Maret 2026 | P | [MacRumors](https://www.macrumors.com/2026/02/24/1password-march-price-increase/) |
| QR Code Generator Pro | ±$133/tahun menurut pengulas | P | [Trustpilot](https://www.trustpilot.com/review/www.qr-code-generator.com?page=9) |
| Aplikasi pemindai QR | $4–10/minggu | P/V | [Kaspersky](https://www.kaspersky.com/blog/beware-of-fleeceware/29204/), [scanapp.org](https://scanapp.org/blog/2026/05/24/why-you-should-avoid-downloading-qr-scanner-apps.html) |

Harga GuitarTuna, Calm, dan Flo tidak bisa dipastikan. Alat penggantinya tetap menyebut nama produknya tanpa angka.

## Pola menagih yang sengaja tidak ditiru

- Langganan mingguan untuk fungsi dasar: [Sophos 2019](https://news.sophos.com/en-us/2019/09/25/fleeceware-apps-overcharge-users-for-basic-app-functionality/), [Sophos 2020](https://news.sophos.com/en-us/2020/04/08/iphone-fleeceware/).
- Unduhan dikunci di langkah terakhir: [ulasan PitchMeAI](https://pitchmeai.com/blog/zety-resume-builder-download-paywall), [keluhan pelanggan](https://www.sikayetvar.com/en/zety-us/i-used-zety-once-but-got-charged-monthly-what-steps-fix-this-issue-q-36446).
- Data kesehatan dibagikan ke pengiklan: [TechCrunch](https://techcrunch.com/2025/08/05/jury-rules-meta-violated-california-privacy-laws-by-collecting-menstrual-health-data-from-flo), [pemberitahuan gugatan](https://www.classaction.org/media/google-flo-long-notice.pdf).

## Kebutuhan khas Indonesia yang membentuk isi aplikasi

| Kenyataan | Jadi fitur | Sumber |
|---|---|---|
| Unggahan CPNS dan lamaran dibatasi ukurannya, misalnya 200 KB JPG | Tombol ≤ 200 KB di Kompres foto dan Pas foto | [Pajakku](https://pajakku.com/artikel/syarat-ukuran-format-dan-background-pasfoto-cpns), [Tirto](https://tirto.id/cara-kompres-foto-jadi-200-kb-untuk-daftar-cpns-2021-di-sscasn-ghsx), [Detik](https://www.detik.com/sumut/berita/d-8789476/catat-ini-ketentuan-swafoto-cpns-2026) |
| Foto KTP disalahgunakan untuk pinjol; masyarakat dianjurkan memberi tanda air | Cap KTP dan Sensor foto | [Kompas](https://www.kompas.com/tren/read/2021/09/15/094247065/cegah-penyalahgunaan-data-ini-cara-beri-watermark-di-ktp-elektronik), [RCTI+](https://www.rctiplus.com/news/detail/terkini/5381481/dukcapil-minta-warga-tak-sembarangan-fotokopi-e-ktp--ini-bahayanya-) |
| PPh 21 memakai TER sejak 2024 dan dihitung ulang di Desember | Gaji bersih menampilkan bulan biasa, THR, dan Desember | PP 58/2023, [PMK 168/2023](https://jdih.kemenkeu.go.id/api/download/e60a82e0-b218-40f5-9d18-b924aa1e11ce/2023pmkeuangan168.pdf) |
| KPR berbunga promo lalu mengambang | Simulasi cicilan bertahap | |

## Dasar perhitungan Gaji bersih

- **Tabel TER**: PP 58/2023. Tabel di aplikasi dicocokkan dengan dua implementasi sumber terbuka yang terpisah (`gajian` dan `pph21` di npm); 125 baris kategori A, B, dan C identik. Halaman lampiran resminya sendiri tidak terjangkau dari lingkungan kerja ini.
- **Tarif Pasal 17**: UU 7/2021. **Biaya jabatan**: PMK 168/2023.
- **BPJS Kesehatan**: [Perpres 64/2020](https://peraturan.bpk.go.id/Download/127554/Perpres%20Nomor%2064%20Tahun%202020.pdf), 1% pekerja dan 4% pemberi kerja, batas upah Rp12 juta.
- **JHT, JP, JKK, JKM**: [PP 46/2015](https://peraturan.bpk.go.id/Download/28934/PP%20Nomor%2046%20Tahun%202015.pdf), [PP 45/2015](https://peraturan.bpk.go.id/Download/28931/PP%20Nomor%2045%20Tahun%202015.pdf), [PP 44/2015](https://peraturan.bpk.go.id/Download/28927/PP%20Nomor%2044%20Tahun%202015.pdf).
- **Batas upah JP Rp11.086.300 sejak Maret 2026**: hanya dari sumber sekunder ([Taalenta](https://taalenta.id/blog/tiga-batas-upah-bpjs-berbeda-potongan-slip-gaji/)). Karena berubah tiap Maret, angkanya bisa diganti sendiri di aplikasi.

## Yang tidak berhasil ditemukan

Tidak ada data survei tepercaya tentang berapa banyak orang Indonesia yang berlangganan aplikasi utilitas. Keputusan memilih 42 alat pertama bertumpu pada harga, keluhan, dan kebutuhan administrasi di atas, bukan pada ukuran pasar.
