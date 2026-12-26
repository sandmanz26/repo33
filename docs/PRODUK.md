# Laci: keputusan produk

## Untuk siapa, untuk apa

Orang yang sesekali butuh alat, bukan pelanggan tetapnya: orang yang belanja, memasak, parkir, patungan, mengurus berkas, melamar kerja, atau kuliah. Mereka memasang satu aplikasi per masalah, lalu bertemu cap air, batas harian, atau masa coba yang lupa dihentikan.

**Janji:** hasil jadi tanpa akun, tanpa iklan, tanpa batas jumlah, dan tanpa berkas keluar dari HP.

## Kenapa "lemari"

Mengumpulkan 94 alat mudah menjadi kotak ikon yang membuat orang berhenti mencari. Tiga jalan masuk dipakai sebagai gantinya:

1. **Cari dengan bahasa masalah.** "200 kb", "cpns", "bagi tagihan", dan "resume" menemukan alat yang benar.
2. **Delapan laci berwarna.** Warnanya ikut ke kepala setiap alat, jadi orang tahu sedang di mana.
3. **Lanjutkan ke.** Hasil satu alat diteruskan ke alat lain tanpa simpan lalu buka ulang. Inilah alasan utama alat sebanyak ini lebih berguna di satu aplikasi daripada terpisah.

Berkas juga bisa masuk dari luar: menu **Bagikan** di WhatsApp atau galeri menawarkan alat yang cocok, dan menekan lama ikon Laci membuka alat yang sering dipakai.

Alat yang dipakai harian bertemu di **Hari ini**, supaya aplikasi punya alasan dibuka setiap hari.

## Sederhana dulu

Alat baru hanya masuk kalau lolos tiga pertanyaan:

1. Bisa dipahami tanpa penjelasan?
2. Selesai di satu layar, tanpa menyiapkan data lebih dulu?
3. Jawabannya terlihat sebelum menggulir?

Pengaturan yang jarang dipakai dilipat. Alat yang butuh banyak persiapan (kasir, stok, jam kerja, ceklis, kunjungan, struk, catatan km) disembunyikan di laci **Kerja**. Tidak dihapus, karena mungkin sudah ada yang menyimpan data di sana: kalau ada datanya, lacinya tampil sendiri.

## Aturan yang dipegang

- Kalau hasilnya bisa salah, katakan sebelum dipakai: OCR, masa subur, pajak, cap KTP.
- Tidak ada fitur yang mengaku lebih dari kemampuannya. Tanda tangan di PDF disebut tanda tangan visual, bukan tersertifikasi.
- Data bisa dibawa pergi: PDF, CSV, atau cadangan terenkripsi.
- Tidak ada pengukuran penggunaan. Satu-satunya umpan balik adalah ulasan toko dan isu di repo.

- Alat ukur menampilkan kira-kira melesetnya. Kalau sensornya tidak ada atau hasilnya tidak yakin, angkanya tidak ditampilkan.
- Catatan yang sedang berjalan disimpan tiap beberapa detik. Rute dan rekaman pulih walau aplikasinya dimatikan sistem.
- Lokasi, kamera, dan mikrofon hanya menyala setelah orang menekan Mulai, dan selalu ada tanda di layar atau notifikasi selama menyala.

## Kenapa 22 alat khusus HP

Ukuran yang dipakai: alatnya memanfaatkan sesuatu yang tidak ada di laptop (kamera di tangan, GPS, sensor gerak, mikrofon, dipakai sambil berdiri), orang sudah membayar versi lainnya, dan intinya tetap utuh tanpa server. Rinciannya di [RISET-MOBILE.md](RISET-MOBILE.md).

- **Kerja** untuk pekerjaan yang biasanya dijual per kursi per bulan. Sekarang disembunyikan sampai dinyalakan. Laporan akhirnya PDF atau CSV yang dikirim sendiri, bukan dasbor.
- **Ukur** untuk sensor yang sudah ada di HP semua orang.

## Sengaja tidak dibuat

| Permintaan | Alasan |
|---|---|
| Pengunduh video media sosial | Melanggar ketentuan layanan dan hak cipta |
| VPN, pelacak telepon, cek nomor penipu | Butuh server |
| Sinkron antarperangkat, kasir untuk beberapa orang | Butuh server. Gantinya cadangan terenkripsi yang dipindahkan sendiri |
| Terjemahan dan ringkasan AI | Modelnya terlalu besar untuk mutu yang layak di HP kelas menengah |
| "Pembersih RAM" dan antivirus | Tidak benar-benar berguna di Android modern |
| Absensi karyawan | Atasan butuh data yang tidak bisa diubah pekerja. Yang ada catatan jam kerja milik sendiri |
| Ukur tensi dan oksigen darah, detektor emas, pengusir nyamuk | HP tidak punya sensornya. Pencarian menjawab terus terang |
| Lacak lokasi otomatis sepanjang waktu | Boros baterai dan izin lokasinya terlalu luas. Gantinya tombol Mulai dan Selesai |

## Risiko

| Risiko | Tindakan |
|---|---|
| Tarif listrik berubah tiap tiga bulan | Bulan berlakunya ditulis di layar, dan tarifnya bisa diisi sendiri |
| App Store menolak pembungkus web (pedoman 4.2) atau aplikasi serupa (4.3) | Rilis Android dan web dulu; iOS lewat "Tambah ke Layar Utama" |
| Pengguna kehilangan HP tanpa cadangan | Peringatan di Data & info, pengingat cadangan, dan format yang bisa dipulihkan di perangkat lain |
| Tarif pajak dan BPJS berubah | Sumber dan tanggal dicantumkan, batas JP bisa diganti, tabel dikunci dengan uji otomatis |
| Orang mengandalkan Siklus haid sebagai kontrasepsi | Peringatan tetap di layar, bukan disembunyikan di menu |
| Izin lokasi presisi, layanan latar, dan alat Detak jantung ditolak Google Play | Isi deklarasi lokasi, layanan latar depan, dan aplikasi kesehatan sebelum mengunggah. Penindakan lokasi mulai 27 Januari 2027 |
| Orang memakai angka ukur untuk hal yang gawat | Rentang di samping angka, dan peringatan di alat yang berisiko: dengkur, detak, luas lahan, kebisingan |
| Merek HP tertentu mematikan perekam latar | Rute ditulis ke berkas oleh bagian native, lalu digabung lagi saat aplikasi dibuka |
| HP pemilik warung hilang | Pengingat cadangan. Foto ikut di dalam cadangan terenkripsi |
| Lupa kata sandi brankas | Dijelaskan sebelum brankas dibuat, karena memang tidak ada jalan pemulihan |

## Berikutnya

1. Uji di 5 sampai 10 HP Android nyata. Emulator tidak bisa menggantikan kamera, senter, kompas, sidik jari, dan mode hemat baterai tiap merek.
2. Bandingkan Detak jantung, Ukur kebisingan, dan Rekam dengkur dengan alat sungguhan, lalu tulis hasilnya di aplikasi.
3. Printer struk Bluetooth 58 mm, setelah ada printernya untuk diuji.
4. Alat NFC, setelah ada kartunya untuk diuji.
