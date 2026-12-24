# Catatan roast

Setiap ronde punya satu aturan: cari alasan orang akan menghapus aplikasi ini, lalu perbaiki atau akui. Kalau sebuah bug pernah terjadi, ada uji yang menjaganya.

## Ronde 1: apakah benar-benar jalan?

Semua alat dijalankan dengan berkas nyata, dan hasilnya dibuka lagi oleh program lain.

| Temuan | Perbaikan |
|---|---|
| Mode offline gagal untuk huruf dan mesin tertentu karena header `Vary` | Service worker mencocokkan berkas tanpa header itu, diuji dengan jaringan dimatikan |
| Data OCR berakhiran `.gz` dibuang alat build Android, jadi Foto ke teks mati di APK | Berkas disimpan tanpa `.gz` |
| Mesin AI ikut terbungkus dua kali | Salinan ganda dibuang: 53 MB menjadi 39 MB |
| Tombol Rekam di teleprompter diam saja kalau kamera belum siap | Tombol baru aktif setelah kamera menyala |

## Ronde 2a: dipakai sebagai orang biasa

Peninjau terpisah menjalankan tugas nyata di layar 360 px dan menemukan 25 hal. Yang paling menyakitkan:

| Temuan | Perbaikan |
|---|---|
| Masa coba yang lewat digeser ke tahun depan, padahal kartunya sudah ditagih | Tampil merah: "Kemungkinan sudah ditagih", dengan pilihan lanjut atau berhenti |
| Membuat kuitansi menandai invoice lunas dan mengubah dokumennya | Kuitansi menjadi dokumen sendiri dengan nomor sendiri |
| Alasan sakit dari surat izin ikut terbawa ke surat pengunduran diri | Isian dipisah per jenis surat |
| Dua puluh halaman pindaian hilang karena satu sentuhan "kembali" | Alat berkas tetap hidup, dengan tulisan "Melanjutkan yang tadi" |
| Struk baru mewarisi pajak dan diskon struk kemarin | "Struk baru" mengosongkan semuanya dan menyimpan yang lama |
| Kompres video menawarkan target yang lebih besar dari videonya | Pilihan yang tidak masuk akal disembunyikan, bawaannya "Separuhnya" |
| "hutang", "3x4", "ngecilin foto", dan "background merah" tidak menemukan apa pun | Pencarian mengenal imbuhan, ragam lisan, dan sinonim. Untuk "pdf ke word", aplikasi bilang terus terang belum bisa |
| Tidak ada mode KTP dua sisi, PDF yang bisa dicari, angka romawi, atau ukuran piksel pasti | Semuanya ditambahkan |

## Ronde 2b: berburu bug di kode

Peninjau kedua membaca kode dan membuktikan dugaannya di browser.

| Temuan | Perbaikan |
|---|---|
| **Mengganti kata sandi utama saat brankas keburu terkunci menghapus seluruh isinya** | Penggantian dibatalkan dan isinya tetap |
| Dua tab saling menimpa catatan | Perubahan disiarkan antartab |
| Pemulihan cadangan yang gagal di tengah menghapus data lama | Satu transaksi: berhasil semua, atau data lama utuh |
| Penyimpanan penuh tetap dilaporkan "Tersimpan" | Muncul peringatan bahwa perubahan tidak tersimpan |
| "Urungkan" membuang catatan yang dibuat sesudahnya | Hanya butir yang dihapus yang dikembalikan |
| Blok sensor tipis tampak hitam di layar, tetapi tidak ada di foto yang disimpan | Semua blok yang terlihat ikut tersimpan |
| PDF bersandi keluar tanpa sandi, diam-diam | Hasilnya dikunci lagi dengan sandi yang sama. Untuk Gabung PDF, ada peringatan |
| PDF yang melarang salin menjadi halaman kosong setelah digabung | Dibuka dengan benar |
| Mikrofon tuner tetap menyala setelah keluar | Dimatikan |
| Suara latar tidak mati sendiri kalau alatnya ditinggal | Pengatur waktunya tetap jalan |
| Rekaman teleprompter hilang karena tombol kembali | Rekaman disimpan sampai aplikasi ditutup |
| QR berisi emoji, kutip lengkung, atau huruf non-Latin menjadi karakter sampah | Teks ditulis sebagai UTF-8 |
| Foto berputar di dalam PDF yang dikompres | Putaran EXIF diabaikan seperti di pembaca PDF |
| Menempel "1.500.000,00" menjadi 150 juta | Sen dibuang |
| Mengetuk nama orang di patungan mengurangi bagiannya | Hanya tombolnya yang bereaksi |

Uji untuk tabel ini juga menangkap perbaikan yang belum benar: percobaan pertama untuk pemulihan cadangan dan foto berputar ternyata tidak cukup.

## Ronde 3: apakah janjinya jujur?

| Janji | Kenyataan yang harus dikatakan |
|---|---|
| "Tidak pernah dikirim ke mana pun" | Tautan peta di Hapus jejak foto membuka situs lain. Sekarang ada keterangannya sebelum diketuk |
| "Kompres foto" | Bisa membesarkan foto yang sudah kecil. Sekarang aslinya yang dipakai dan itu dikatakan |
| "Pengingat" | Hanya otomatis di aplikasi Android. Di web, pengingatnya lewat kalender |
| Sensor mosaik | Untuk angka dan teks, aplikasi menyarankan blok hitam |

## Yang masih lemah

- **Belum diuji di HP nyata.** Semua uji berjalan di Chromium desktop. APK berhasil dibangun, tetapi belum dipasang di perangkat.
- **HEIC, H.264, dan AAC** bergantung pada dekoder perangkat, dan belum diuji dengan berkas dari iPhone.
- **Hapus latar** kalah rapi dari remove.bg untuk rambut tipis. Karena itu ada kuas perapi.
- **Beberapa tabel pajak dan BPJS** perlu diperbarui saat aturannya berubah.
