# Laci

42 alat yang biasanya berbayar dalam satu aplikasi mobile React. Tanpa backend: semua berkas dan catatan diproses serta disimpan di perangkat.

| Laci | Isi |
|---|---|
| Dokumen (11) | Pindai dokumen, gabung, atur halaman, kompres, tanda tangan, PDF ke gambar, kunci dan buka, cap dan nomor, foto ke teks, CV, surat |
| Foto (7) | Kompres, pas foto, hapus latar, sensor, cap KTP, hapus jejak, potong feed |
| Uang (6) | Catat keuangan, patungan, invoice, pantau langganan, gaji bersih, simulasi cicilan |
| Diri (7) | Kebiasaan, fokus, kartu hafalan, puasa berkala, siklus haid, timer latihan, latihan napas |
| Suara & video (6) | Suara latar, potong audio, kompres video, teleprompter, tuner, metronom |
| Kode & kunci (5) | Buat QR, pindai QR, kunci berkas, brankas sandi, kode verifikasi |

## Menjalankan

Butuh Node 24 (syarat Capacitor 9).

```bash
npm ci
```

```bash
npm run dev
```

Buka alamat yang muncul dari HP di jaringan yang sama. Kamera dan mikrofon hanya aktif lewat HTTPS atau `localhost`.

## APK Android

Setiap push membangun APK uji lewat GitHub Actions: buka tab **Actions**, pilih proses terakhir, lalu unduh `laci-debug-apk`. Untuk membangun sendiri, pasang Android Studio, lalu:

```bash
npm run android
```

```bash
cd android && ./gradlew assembleDebug
```

Untuk Play Store dibutuhkan kunci penandatanganan milikmu sendiri.

## Versi web

`npm run build` menghasilkan folder `dist/` yang bisa ditaruh di hosting statis mana pun. Setelah dibuka sekali, aplikasinya jalan tanpa internet; mesin besar diunduh lewat **Data & info → Siapkan semua**.

## Uji

```bash
npm test
```

```bash
npm run build && npm run e2e
```

`npm test` memeriksa hitungan: pajak, KPR, patungan, enkripsi, kode TOTP (vektor RFC 6238), siklus, deteksi kertas dan nada. `npm run e2e` menjalankan 42 alat dan 16 skenario bug yang pernah terjadi dengan berkas nyata di Chromium, membuka hasilnya lagi untuk diperiksa, dan gagal kalau ada satu pun permintaan ke luar aplikasi.

## Susunan

- `src/catalog.ts`: daftar alat, kata kunci pencarian, harga pembanding
- `src/tools/`: satu berkas per alat, dimuat saat dibuka
- `src/lib/`: hitungan dan mesin tanpa tampilan
- `src/ui/`: komponen bersama
- `docs/`: [keputusan produk](docs/PRODUK.md), [riset dan sumber harga](docs/RISET.md), [catatan roast](docs/ROAST.md)

## Lisensi pihak ketiga

Model hapus latar U²-Net (Apache-2.0), Tesseract (Apache-2.0), pdf.js (Apache-2.0), ONNX Runtime (MIT), pdf-lib versi Cantoo (MIT), zxing-wasm (MIT), Mediabunny (MPL-2.0), LAME lewat lamejs (LGPL), libheif lewat heic-to (LGPL-3.0). Foto uji `e2e/fixtures/orang.jpg` adalah foto NASA, domain publik.
