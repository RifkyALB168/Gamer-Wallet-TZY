# PRD Gamer Wallet TZY — Tugas Besar II

Diperbarui 29 Desember 2026 berdasarkan `main` di GitHub pada commit [`d6754cb`](https://github.com/RifkyALB168/Gamer-Wallet-TZY/commit/d6754cb). Status per anggota memisahkan implementasi yang sudah masuk `main` dan pengujian yang sudah dijalankan di production.

## Keputusan tim

- Keenam anggota sudah menyetujui pembagian tugas di PRD ini.
- Tenggat pengumpulan akhir yang tercatat adalah **20 Desember 2026**.
- Styling frontend menggunakan **Tailwind CSS**, meneruskan stack frontend UTS.
- Rilis production awal sudah berjalan dengan frontend dan backend di Vercel serta database Neon PostgreSQL. Backend memakai opsi cadangan Vercel karena layanan Free Render meminta kartu.

## Link production

| Layanan | Link | Status |
| --- | --- | --- |
| Frontend | [Gamer Wallet TZY](https://gamer-wallet-tzy.vercel.app/) | Home, Detail Game, dan Wishlist merespons HTTP 200. |
| Wishlist | [Halaman Wishlist](https://gamer-wallet-tzy.vercel.app/wishlist) | Halaman dapat dibuka. CRUD dan Groq terverifikasi melalui API production dengan akun demo. Uji dari UI sesudah login menunggu UI akun. |
| Backend | [Health check](https://project-uqkk5.vercel.app/api/v1/health) | HTTP 200. API versi 1 tersedia melalui `/api/v1`. |
| Dokumentasi API | [Swagger](https://project-uqkk5.vercel.app/docs) · [OpenAPI JSON](https://project-uqkk5.vercel.app/docs-json) | HTTP 200. Cakupan saat ini adalah Wishlist. |
| Database | Neon PostgreSQL, region Singapura | Lima migrasi Prisma sudah diterapkan. |

## Tujuan dan ruang lingkup

Gamer Wallet TZY membantu gamer PC Indonesia membandingkan harga dalam rupiah, menyimpan game yang diincar, merencanakan tabungan, dan menemukan giveaway aktif. Versi akhir mempertahankan frontend UTS (React, Vite, Tailwind, React Router) dan menambahkan backend REST, akun, penyimpanan PostgreSQL, serta bantuan LLM pada fitur yang relevan. Pengunjung tetap dapat membuka katalog, Detail Game, dan Game Gratis tanpa login. Login diperlukan untuk menyimpan data pribadi dan memakai bantuan LLM.

Versi akhir mencakup Home, Cari Game, Detail Game, Game Gratis, Wishlist, Budget Planner, Kontak/Tentang, dan 404, serta Register, Login, dan pengaturan profil. Pembelian tetap terjadi di toko melalui tautan resmi dari penyedia data. Pembayaran, notifikasi harga, dan integrasi akun toko berada di luar lingkup.

## Audit terhadap spesifikasi pengumpulan

Spesifikasi membagi nilai menjadi **20% kelompok** (Git, laporan, integrasi) dan **80% individu** (Git, backend, frontend, testing, keamanan, optimasi, deployment, dan integrasi LLM). Checklist individu mencantumkan REST, CRUD lewat Prisma, validasi DTO dan sanitasi, error handling, testing, serta implementasi fitur LLM. Checklist kelompok mencantumkan autentikasi dan otorisasi JWT, Swagger/OpenAPI, CORS dan variabel lingkungan, optimasi, deployment production, serta integrasi LLM.

| Aspek | Kondisi di repo saat audit | Yang diperlukan untuk pengumpulan |
| --- | --- | --- |
| Git kelompok dan individu | Riwayat PR dan merge tersedia, termasuk PR #18 untuk verifikasi rilis Wishlist. | Lengkapi referensi commit dan PR tiap anggota di laporan akhir. |
| Frontend UTS | Cari Game dan Detail Game memakai CheapShark. Preset, Wishlist akun, dan UI tiket sudah tersedia. Game Gratis memakai GamerPower melalui proxy. | Selesaikan UI akun/profil, feed Home, Budget Planner berbasis Wishlist, bookmark Game Gratis, dan alur LLM yang masih terbuka. |
| REST, backend, dan database | NestJS, Prisma, dan Neon berjalan. Resource `WishlistItem`, `SearchPreset`, `BudgetPlan`, dan `ContactTicket` sudah ada. | Tambahkan CRUD `PlayerProfile` dan `GiveawayBookmark`, lalu terapkan migrasinya. |
| Validasi, sanitasi, dan error | Validasi DTO global dan penanganan exception sudah ada. Wishlist sudah diuji dengan sejumlah input dan keadaan sesi yang gagal. | Lengkapi tes input, status HTTP, dan state loading, kosong, atau gagal untuk alur yang tersisa. |
| Autentikasi, otorisasi, dan keamanan | API register/login, JWT, guard, CORS, dan peran admin untuk tiket sudah masuk `main`. Pemisahan Wishlist dua akun teruji di production. | Hubungkan UI login dan uji kepemilikan resource serta peran admin pada modul masing-masing. |
| Testing | Build frontend dan backend lulus pada `d6754cb`. Sebanyak 25 tes Jest lulus, termasuk tujuh tes Wishlist. Lint masih melaporkan empat error di `ContactTicketSection`, `Footer`, dan `NotFound`. | Lengkapi tes per modul dan skenario integrasi, lalu jalankan ulang build, lint, dan tes sebelum rilis akhir. |
| Dokumentasi dan laporan | [Dokumentasi API](./API-SPEC.md), Swagger Wishlist, dan laporan bukti Rifky sudah tersedia. | Perluas cakupan Swagger, lengkapi README setup dan rilis, lalu gabungkan bukti setiap anggota dalam laporan kelompok. |
| Optimasi | Pencarian memakai debounce, kurs memakai cache, dan proxy GamerPower mengirim header cache. Uji duplikasi Wishlist menunjukkan satu panggilan CheapShark untuk dua percobaan penambahan game yang sama. | Lampirkan pengukuran debounce dan cache katalog, kurs, serta feed dengan kondisi uji yang sama. |
| Deployment | Rilis awal frontend, backend, dan database sudah aktif. Health check, Swagger, dan API Wishlist termasuk Groq sudah terverifikasi. | Verifikasi alur UI yang masih terbuka di production dan catat prosedur rilis ulang. |
| LLM | Service Groq bersama tersedia. Wishlist teruji di production dan endpoint penjelasan Budget Plan sudah ada. Draf tiket masih memakai fallback template. | Hubungkan filter Cari Game, ringkasan Home, penjelasan Budget Planner di UI, rekomendasi Game Gratis, dan draf tiket ke alur Groq masing-masing. |

## Kriteria penerimaan produk

| Area | Perilaku yang harus bisa didemokan |
| --- | --- |
| Akun dan Home | Pengguna dapat mendaftar, login, membuka profil, serta mengubah preferensi. Home menampilkan deal dan giveaway dari API. Kegagalan satu feed tidak mengosongkan bagian lain. Pengguna yang login dapat meminta ringkasan Home dari LLM. |
| Cari Game | Pencarian berdasarkan judul, filter harga dan toko, debounce, dan empty state tetap bekerja. Pengguna login bisa membuat, membuka, mengubah, dan menghapus preset pencarian. LLM dapat menerjemahkan kalimat pencarian ke filter yang bisa diperiksa sebelum diterapkan. |
| Detail Game dan Wishlist | Detail menampilkan harga normal/diskon antar toko dalam rupiah, diurutkan dari termurah, serta rekor harga terendah jika tersedia. Tambah/hapus Wishlist berfungsi dari Cari Game dan Detail Game. Halaman Wishlist menampilkan daftar milik akun, total perkiraan rupiah, dan edit catatan. User bisa meminta bantuan memilih prioritas dari daftar tersebut. Grafik bulanan hanya tampil jika datanya tersedia. |
| Game Gratis | Giveaway aktif dapat difilter berdasarkan platform dan tipe. Pengguna login dapat menyimpan giveaway dan memperbarui status bookmark atau menghapusnya. LLM menyusun shortlist dari giveaway aktif yang dikirim server. Atribusi GamerPower tetap ada. |
| Budget Planner | Total dihitung dari item Wishlist milik akun, dengan input nominal bulanan bilangan bulat positif. Estimasi adalah pembulatan ke atas dari total rupiah dibagi nominal bulanan. Wishlist kosong menghasilkan 0 bulan. Pengguna dapat menyimpan, membaca, mengubah, dan menghapus rencana. LLM menjelaskan hasil hitung aplikasi. |
| Kontak/Tentang | Info tim dan sumber data tetap publik. Form untuk pengguna login menyimpan tiket. Pemilik dapat melihat tiketnya dan mengubah atau menghapus tiket yang belum diproses. Admin dapat meninjau dan memperbarui status. LLM menyarankan draf dari kategori dan pilihan masalah, lalu pengguna dapat menyunting sebelum mengirim. |

Tampilan mendukung HP dan laptop, fokus keyboard terlihat, dan field tetap punya label serta pesan error. Harga rupiah diberi label perkiraan dan tanggal kurs bila tersedia. Data akun tetap ada saat pengguna keluar, masuk kembali, atau memakai perangkat lain. Untuk data UTS di `localStorage`, sediakan impor atas tindakan pengguna setelah login pada perangkat lama, dengan pencegahan duplikat Wishlist. Isi browser tidak langsung dikaitkan dengan akun yang baru masuk.

## Arsitektur dan kontrak bersama

- **Frontend:** pertahankan `src/` dan build Vite di root. Gunakan klien API bersama dengan `VITE_API_BASE_URL`, penanganan sesi, dan pesan error yang konsisten.
- **Backend:** gunakan Node.js, NestJS + TypeScript, Prisma + Neon PostgreSQL, JWT, dan Jest. Taruh backend di `server/` agar deploy frontend dan backend bisa dipisah di repo yang sama. Paparkan REST di `/api/v1` dan Swagger/OpenAPI di `/docs`. Sediakan endpoint health check yang tidak membuka detail internal.
- **Data publik:** backend menyediakan adapter CheapShark, GamerPower, dan Frankfurter. Pindahkan pemanggilan halaman secara bertahap ke backend. Gunakan timeout dan cache berbatas waktu untuk respons publik. Pertahankan logika fallback UI saat provider gagal dan dokumentasikan kapan proxy GamerPower lama bisa dilepas.
- **Data akun:** model utama `User`, `PlayerProfile`, `WishlistItem`, `SearchPreset`, `BudgetPlan`, `GiveawayBookmark`, dan `ContactTicket`. Setiap resource pribadi terkait `userId`. Gunakan constraint unik untuk profil per user, wishlist per game per user, dan bookmark per giveaway per user. Simpan harga snapshot Wishlist dalam USD; konversi saat tampil. Simpan nominal budget sebagai rupiah bulat.
- **REST:** gunakan `POST` untuk membuat (201), `GET` untuk membaca (200), `PATCH` untuk mengubah (200), dan `DELETE` untuk menghapus (204). Untuk kegagalan gunakan 400 input tidak valid, 401 sesi tidak valid, 403 akses admin ditolak, 404 resource tidak ditemukan atau bukan milik peminta, dan 409 untuk konflik seperti duplikasi. Gunakan 429 saat batas permintaan tercapai dan status 5xx yang sesuai untuk kegagalan upstream. Error memakai format bersama `{ code, message, details? }`.
- **Validasi dan otorisasi:** DTO memvalidasi tipe, batas panjang, angka, enum, dan query. Terapkan allowlist field, rapikan input teks, tolak properti asing, dan render konten sebagai teks. Hash password, tetapkan masa berlaku JWT, dan verifikasi JWT lewat guard untuk endpoint pribadi. Ambil identitas dari token, bukan body permintaan. Role admin hanya ditetapkan lewat prosedur backend. Gunakan query Prisma berbasis pemilik dan jangan log token, password, atau input kontak.
- **LLM:** mulai dengan Groq melalui satu service backend yang dipakai semua modul, dengan model yang dapat disetel lewat environment. Tiap fitur punya input dan format keluaran terdefinisi, tombol pemicu di UI, penanganan timeout/error, serta validasi keluaran. Batasi jumlah data dan permintaan per akun. Kirim hanya data yang diperlukan, tanpa email, password, token, catatan pribadi, atau isi tiket. Angka, harga, rekomendasi yang merujuk ID, dan tautan tetap bersumber dari data aplikasi. Aksi simpan, kirim, dan ubah data tetap memerlukan tindakan pengguna. CRUD tetap berfungsi saat provider LLM gagal.
- **Deployment:** rilis berjalan di Vercel Drop untuk frontend dan backend, dengan Neon untuk PostgreSQL. Frontend memakai rewrite SPA dan meneruskan `/api/v1` ke backend dari domain yang sama. Simpan `DATABASE_URL`, `JWT_SECRET`, dan `GROQ_API_KEY` di environment backend. Jalankan migrasi Prisma sebelum merilis perubahan schema. Deployment dari Vercel Drop perlu diperbarui lewat rilis terpisah setelah perubahan kode di-push.

## Pembagian tugas dan status per anggota

Setiap anggota bertanggung jawab atas satu alur CRUD dari frontend, satu fitur LLM yang bisa didemokan, dan bagian dari bukti kelompok. Kolom selesai mencatat implementasi yang sudah masuk `main`. Verifikasi production dicantumkan pada modul yang sudah diuji.

| Anggota | Selesai | Masih tersisa | Tiket |
| --- | --- | --- | --- |
| **Rifky** | Detail Game dan tombol simpan dari Cari Game/Detail Game, migrasi Wishlist lokal, CRUD `/wishlist-items`, catatan, serta rekomendasi Groq di `/wishlist-items/ai/priorities`. Swagger dan tes Wishlist masuk lewat PR #18. API Wishlist dan Groq teruji di production. | Koordinasikan dan dokumentasikan demo production dari login, Cari Game, Detail Game, Wishlist hingga Budget Planner bersama Raken dan Ibnu. | [#21](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/21) |
| **Affan** | Cari Game melalui CheapShark, filter judul/harga/toko, debounce, CRUD `/search-presets`, dan panel preset lewat PR #16. | Hubungkan kalimat pencarian ke filter yang bisa disunting lewat `/search-presets/ai/filters`. Uji input dan kegagalan provider, ukur debounce/cache katalog, dan verifikasi dari UI production. | [#22](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/22) |
| **Raken** | Fondasi NestJS, API register/login dan pemeriksaan sesi, JWT, guard, serta CORS. Infrastruktur rilis tim sudah aktif di Vercel dan Neon. | Buat UI Register/Login/Logout dan profil (`/profiles`), ganti data mock Home dengan feed aktual, dan sambungkan ringkasan Groq (`/profiles/ai/home-summary`). Catat rilis dan verifikasi alur akun serta Home di production. | [#19](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/19) |
| **Ibnu** | CRUD `/budget-plans`, perhitungan estimasi, dan endpoint Groq `/budget-plans/ai/explain` masuk lewat PR #17. Integrasi Budget Plan dan Wishlist sudah diuji lewat API lokal. | Ganti `mockGames` di UI dengan Wishlist akun. Hubungkan rencana tersimpan dan penjelasan Groq. Uji pembulatan, Wishlist kosong, nominal invalid, akses lintas akun, cache kurs, dan demo production. | [#20](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/20) |
| **Fattan** | Daftar dan filter giveaway Game Gratis, proxy GamerPower, serta service Groq bersama tersedia. | Tambahkan CRUD `/giveaway-bookmarks` dan UI bookmark, pindahkan feed ke backend dengan cache dan timeout, serta hubungkan rekomendasi giveaway aktif (`/giveaway-bookmarks/ai/picks`). Uji dan ukur cache serta kegagalan provider. | [#23](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/23) |
| **Rosa** | Halaman Kontak/Tentang dan CRUD `/contact-tickets` dengan akses pemilik dan admin. UI tiket memiliki fitur draf dengan fallback template. | Hubungkan `/contact-tickets/ai/draft` ke Groq melalui `LlmService.generate` dan verifikasi akses serta status tiket. Koordinasikan perluasan Swagger, selesaikan lint, QA HP/laptop dan aksesibilitas, serta gabungkan laporan kelompok. | [#24](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/24) |

Path API di tabel relatif terhadap `/api/v1`. Setiap pemilik modul mendokumentasikan endpoint-nya di Swagger, menguji modulnya di production, dan melampirkan bukti untuk laporan. Raken mencatat konfigurasi deployment bersama di README. Rosa menggabungkan hasil QA dan laporan kelompok.

### Status tugas Rifky

- **Sudah masuk `main`.** Integrasi Wishlist dan Detail Game [PR #8](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/8), CRUD Wishlist serta migrasi data lokal [PR #10](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/10), prioritas pembelian dengan Groq [PR #13](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/13), dan Swagger serta tujuh tes khusus Wishlist [PR #18](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/18).
- **Verifikasi lokal di `d6754cb`.** Build frontend dan backend lulus, dengan 25 tes Jest lulus. Uji dua akun pada database sementara memverifikasi CRUD, input salah (400), tanpa sesi (401), akses ke item akun lain (404), dan duplikasi (409). Penambahan duplikat tidak memicu panggilan CheapShark tambahan, dan 10 dari 11 game milik akun dikirim ke Groq tiruan.
- **Demo integrasi lokal.** Portal 2 ditemukan dari Cari Game, disimpan lewat Detail Game, dan catatannya tetap tampil setelah Wishlist dimuat ulang. Tombol **Minta saran** menerima HTTP 200 dari API Wishlist yang memakai Groq langsung. Integrasi sampai Budget Planner sudah teruji di API. Langkah demo dan pemeriksaan status HTTP ada di [dokumentasi API](./API-SPEC.md).
- **Verifikasi production.** Uji langsung melalui API dari domain frontend mengonfirmasi login, CRUD Wishlist, duplikasi (409), pemisahan data dua akun (404), dan saran Groq untuk Portal 2 (200). Bukti tersedia di laporan kontribusi Rifky.
- **Masih diperlukan untuk demo lengkap.** [Tiket Rifky #21](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/21) bergantung pada [UI akun #19](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/19) dan [integrasi Budget Planner #20](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/20).

## Milestone dan dependensi

1. **Fondasi dan rilis awal selesai.** NestJS, JWT, Prisma/Neon, service Groq, dan deployment Vercel sudah tersedia. Health check, Swagger Wishlist, dan API Wishlist sudah diuji di production.
2. **Penyelesaian fitur masih berjalan.** Kerjakan tiket tiap anggota dan gabungkan migrasi baru secara berurutan. Gunakan mock untuk tes kegagalan provider.
3. **Integrasi UI menunggu akun dan Budget Planner.** Rilis UI login dan sambungan Budget Planner ke Wishlist untuk mendemokan alur lengkap. Uji pemisahan dua akun dan persistensi data setelah halaman dimuat ulang.
4. **Verifikasi rilis dan bukti pengumpulan masih tersisa.** Jalankan ulang build, lint, dan tes. Terapkan migrasi dan rilis ulang bila diperlukan, verifikasi alur dari domain production, lalu lengkapi README dan laporan dengan hasil uji dan pengukuran.

## Bukti yang harus dikumpulkan

**Kelompok (20%).** Link repo serta riwayat PR, laporan berisi pembagian kerja dan integrasi tiap modul, link frontend/backend/Swagger, bukti migrasi database dan alur production tanpa membocorkan kredensial, serta hasil build, lint, tes, dan pengukuran optimasi. Dalami QA UI dengan checklist `RUBRIK-Penilaian.md` yang sudah ada.

**Individu (80%).** Per anggota, cantumkan link commit/PR, penjelasan resource CRUD dan UI-nya, hasil tes Jest, contoh 400/401/403 atau 404 yang relevan, bukti satu optimasi yang terukur, dan screenshot/demo fitur LLM yang berjalan di production. Pengujian modul minimal mencakup CRUD berhasil, input salah, pengunjung tanpa sesi, akses lintas akun, serta keluaran LLM valid dan kegagalan provider dengan mock. Screenshot/API output yang dipakai sebagai bukti harus memakai akun dan data demo.

Pertahankan kebiasaan proyek memakai branch per fitur dan review anggota lain sebelum merge. Minimal tiga commit bermakna per anggota dan 15 commit total tetap menjadi target internal dari PRD lama. Konfirmasi format laporan resmi dan kanal pengumpulan saat panduan kelas tersedia.
