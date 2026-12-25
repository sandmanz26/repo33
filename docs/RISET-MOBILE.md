# Riset 2: alat yang hanya masuk akal di HP

Dikerjakan 25 Desember 2026, lewat empat jalur terpisah: SaaS lapangan, aplikasi sensor untuk konsumen, batas teknis Android dan browser, serta akurasi dan klaim.

## Seberapa bisa dipercaya

- **Tidak ada halaman harga yang dibuka langsung.** Jaringan tempat riset ini dikerjakan memblokir situs vendor dan Google Play. Semua angka dibaca dari cuplikan mesin pencari atas halaman di tautannya. Cek ulang sebelum dipakai untuk iklan atau materi toko.
- Mutu sumber: `R` halaman atau daftar toko milik produknya · `P` pihak ketiga · `V` ditulis pesaing.
- Kebanyakan harga adalah harga Amerika Serikat dalam dolar. Harga Indonesia sering berbeda.
- Rumus dan contoh hitungan diperiksa ulang dengan program terpisah, lalu dikunci di uji otomatis.

## Yang dijual orang, dan yang sebenarnya butuh server

| Alat di Laci | Pembanding | Harga | Mutu | Yang hilang tanpa server |
|---|---|---|---|---|
| Kamera bukti | [Timemark](https://www.timemark.com/pricing) | $5/pengguna/bulan | R | Bukti asli yang diverifikasi pihak ketiga, foto tim langsung |
| Kamera bukti | [CompanyCam](https://help.companycam.com/en/articles/14477655-companycam-plans-explained) | mulai $79/bulan | R | Sama |
| Ceklis & serah terima | [SafetyCulture, kini Mitti](https://mitti.com/pricing) | $24/kursi/bulan | R | Menugaskan orang lain, analisis banyak lokasi |
| Kunjungan & antar | [Detrack](https://www.detrack.com/pricing/) | $29/pengemudi/bulan | R | Lacak langsung untuk pelanggan |
| Stok barang | [Sortly](https://www.sortly.com/pricing/) | $49/bulan, gratis hanya 100 barang | R | Beberapa orang mengubah stok yang sama |
| Kasir & kasbon | [Majoo](https://majoo.id/harga) | Rp249.000/outlet/bulan | R | Banyak kasir, memastikan QRIS masuk |
| Kasir & kasbon | [Kasir Pintar](https://help.kasirpintar.co.id/knowledge-base/kasir-pintar-free-dan-premium/) | Pro Rp55.500/bulan | R | Sama |
| Catatan km & BBM | [MileIQ](https://mileiq.com/pricing) | $13,99/bulan | R | Tidak ada yang penting |
| Struk ke laporan | [SparkReceipt](https://sparkreceipt.com/pricing/) | $6,90/bulan | R | Persetujuan atasan |
| Jam kerja & lembur | [Supershift](https://apps.apple.com/us/app/supershift-shift-calendar/id1104165041) | $9,99/tahun | R | Absensi resmi kantor |
| Hitung di foto | [CountThings](https://countthings.com/guides/0044) | $119,99/bulan | R | Model terlatih per jenis benda |
| Ukur lahan | [GPS Fields Area Measure](https://apps.apple.com/us/app/-/id1123033235) | $70,99/tahun | R | Peta satelit |
| Ukur dari foto | [ImageMeter Pro](https://www.appbrain.com/app/imagemeter-pro/de.dirkfarin.imagemeterpro) | $9,99 | P | Tidak ada |
| Ukur kebisingan | [Decibel X](https://apps.apple.com/us/app/decibel-meter-sound-db-noise/id448155923) | $49,99–59,99/tahun | R | Tidak ada |
| Arah matahari | [PhotoPills](https://apppricinglab.com/app/apple/596026805) | $10,99 sekali bayar | P | Peta |
| Salat & kiblat | [Muslim Pro](https://apps.apple.com/us/app/muslim-pro-quran-prayer-times/id388389451) | $34,99/tahun | R | Tidak ada untuk jadwal dan arah |
| Lari & sepeda | [Strava](https://selular.id/2026/03/strava-turunkan-harga-langganan-hingga-40-di-indonesia/) | Rp349.900/tahun di Indonesia | P | Segmen, papan peringkat, teman |
| Rekam dengkur | [SnoreLab](https://apps.apple.com/app/id529443604) | $39,99 | R | Tidak ada |
| Stop motion | [Stop Motion Studio Pro](https://apps.apple.com/gb/app/id640564761) | $6,99 sekali bayar | R | Tidak ada |
| Spido & HUD | [Speedometer](https://apps.apple.com/us/app/digital-gps-mph-speedometer/id1351828788) | $12,99/tahun | R | Tidak ada |

## Lima temuan yang mengubah rancangan

1. **Batas jumlah adalah paywall utamanya.** Sortly berhenti di 100 barang, MileIQ di 40 perjalanan sebulan, SafetyCulture di lima templat aktif. Menghapus batas itu tidak menambah biaya apa pun kalau datanya di HP.
2. **Mulai dan Selesai lebih baik daripada deteksi otomatis.** Keluhan terbanyak pada pencatat kilometer adalah baterai boros dan perjalanan yang terlewat. Deteksi otomatis juga menuntut izin lokasi sepanjang waktu, yang diawasi ketat Google Play.
3. **Alat ukur dijual mingguan dan jarang mengaku bisa salah.** Waterpas, penggaris, dan pengukur lahan biasa ditagih $4 sampai $10 per minggu. Karena itu setiap ukuran di Laci menampilkan kira-kira melesetnya.
4. **Absensi karyawan tidak jujur kalau tanpa server.** Atasan butuh data yang tidak bisa diubah pekerja. Yang dibuat adalah catatan milik pekerja sendiri.
5. **"Bayar sekali, tidak butuh internet" sudah terbukti laku** di Indonesia, misalnya [Kasgo](https://shop-id.tokopedia.com/pdp/1736005122242610669) (klaim penjualnya sendiri).

## Akurasi yang dipakai di layar

| Alat | Angka terbitan | Cara Laci menyikapinya |
|---|---|---|
| Detak jantung | Selisih rata-rata −0,32 denyut dari alat medis pada orang dewasa yang istirahat ([meta-analisis 2018](https://cardio.jmir.org/2018/1/e4)). Beberapa aplikasi meleset lebih dari 20 denyut ([ESC](https://escardio.org/The-ESC/Press-Office/Press-releases/consumers-warned-about-accuracy-of-heart-rate-apps)) | Angka baru keluar setelah beberapa jendela berturut-turut cocok. Kalau tidak, ditulis tidak terbaca |
| Kebisingan | Hanya 4 dari 10 aplikasi iOS pilihan berada dalam 2 dB ([NIOSH](https://pmc.ncbi.nlm.nih.gov/articles/PMC4659422)); antar-HP Android sangat beragam | Peringatan tetap di layar sampai dikalibrasi |
| GPS | Biasanya sekitar 4,9 m di langit terbuka ([GPS.gov](https://archive.gps.gov/systems/gps/performance/accuracy/)). Galat acak membuat jarak kepanjangan ([Ranacher dkk.](https://arxiv.org/abs/1504.04504)) | Titik yang bergerak kurang dari galatnya tidak dihitung. Sinyal putus tidak ditarik garis lurus |
| Luas lahan | Hitungan sendiri: sekitar 7% untuk 100 × 100 m kalau tiap titik meleset 5 m | Luas selalu disertai rentang, dan disebut bukan pengganti ukur BPN |
| Dengkur | SnoreLab dibanding alat klinik: 94,7%, tetapi kejadian napas tersumbat tidak terdeteksi ([studi](https://pmc.ncbi.nlm.nih.gov/articles/PMC8304057)) | Tidak ada klaim apnea atau tahap tidur. Pendeteksi kami sendiri **belum divalidasi** |
| Ukur dari foto | Simulasi sendiri: 1,5–4,6% dengan kartu pada jarak 50 cm; benda yang lebih tinggi 5 cm dari acuannya meleset 11% | Rentang per garis, dan peringatan acuan harus sebidang |
| Tinggi benda, waterpas | Tidak ada angka umum yang ditemukan | Kalibrasi balik 180°, dan rentang pada tinggi benda |

Waktu salat memakai kriteria yang lazim dipakai Kemenag: Subuh 20°, Isya 18°, dan ihtiyat 2 menit ([ringkasan kriteria](https://rukyatulhilal.org/jadwalshalat/kriteria.html), sumber sekunder). Jadwal resmi bisa berbeda satu dua menit, jadi tiap waktu bisa digeser.

Upah lembur mengikuti PP 35/2021: 1/173 upah sebulan per jam, 1,5 kali untuk jam pertama dan 2 kali untuk jam berikutnya pada hari kerja, dengan tarif sendiri untuk hari libur.

Tanggal merah 2026 dan 2027 ditulis dari paket [`holidays`](https://pypi.org/project/holidays/) 0.111 dan jumlahnya dicocokkan dengan pemberitaan SKB 3 Menteri (No. 1497, 2, dan 5 Tahun 2025; No. 1205, 3, dan 2 Tahun 2026). Naskah SKB-nya sendiri belum dibuka. Cuti bersama tidak dihitung libur, karena di perusahaan swasta cuti bersama memotong cuti tahunan. Setiap hari bisa diubah dengan tangan, dan daftarnya perlu ditambah setiap tahun.

## Yang diminta orang tetapi tidak dibuat

| Permintaan | Kenapa tidak |
|---|---|
| Ukur tensi, oksigen darah, gula darah | HP tidak punya sensornya. Pembuat aplikasi tensi pernah [ditindak FTC](https://ftc.gov/news-events/press-releases/2016/12/marketers-blood-pressure-app-settle-ftc-charges-regarding), dan Google Play melarang oksimeter yang hanya aplikasi |
| Detektor emas | Emas tidak mengubah medan magnet, jadi kompas HP tidak bisa mencarinya |
| Pengusir nyamuk ultrasonik | [Uji konsumen](https://www.ocu.org/tecnologia/telefono/noticias/apps-antimosquitos): gigitannya sama saja |
| Tahap tidur dan deteksi apnea | Tidak bisa dipastikan dari suara saja |
| Penggaris AR | Meleset hitungan sentimeter. Foto dengan benda acuan lebih teliti |
| Mengubah QRIS statis menjadi bernominal | Caranya mudah, tetapi tidak ditemukan aturan yang jelas membolehkannya. Kasir menampilkan QRIS asli, dan uang masuk tetap harus dicek sendiri |
| Variabilitas detak dan "tingkat stres" | Kamera 30 gambar per detik terlalu kasar. Simulasi kami membaca 10 ms sebagai 21 ms |
| Alat NFC, printer struk Bluetooth | Mungkin dibuat, tetapi tidak jujur dirilis tanpa perangkat untuk mengujinya |

Kalau orang mencari hal-hal di atas, aplikasi menjawab terus terang dan menunjukkan alat terdekat yang benar-benar bisa.

## Aturan toko yang perlu diurus sebelum rilis

- **Lokasi presisi.** Google Play mulai menindak aplikasi tanpa deklarasi izin lokasi presisi pada [27 Januari 2027](https://support.google.com/googleplay/android-developer/thread/479832550/mandatory-steps-for-location-permission-policy-compliance-by-january-27-2027?hl=en).
- **Layanan latar depan.** Jenis `location`, `microphone`, dan `mediaPlayback` [wajib dideklarasikan](https://support.google.com/googleplay/android-developer/answer/13392821?hl=en).
- **Detak jantung.** Isi deklarasi aplikasi kesehatan dan cantumkan [kalimat bukan alat medis](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en).
- **Pedoman Kemenkes September 2026** tentang perangkat lunak alat kesehatan ([HK.01.07/MENKES/951/2026](https://jdih.kemkes.go.id/storage/documents/pdfs/2026kepmenkes951.pdf)). Pengecualian untuk aplikasi kebugaran tidak kami temukan, jadi minta pendapat ahli hukum sebelum merilis alat Detak jantung.

## Yang tidak ditemukan

Jumlah pasang dan ulasan di Google Play, ulasan bintang satu dari pengguna Indonesia, galat derajat waterpas HP, dan data survei berapa banyak orang Indonesia yang membayar alat semacam ini. Urutan prioritas bertumpu pada harga pembanding dan keluhan yang ada, bukan ukuran pasar.
