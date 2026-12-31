# PRD Gamer Wallet TZY — Tugas Besar II

Diperbarui 31 Desember 2026 berdasarkan rilis kode production [`075f292`](https://github.com/RifkyALB168/Gamer-Wallet-TZY/commit/075f292f30a3d9fd81444244d70cef8d13391279). Alur Rifky [#21](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/21) lulus. QA Home, Kontak, Game Gratis, profil, dan preset juga lulus di production.

## Keputusan tim

- Keenam anggota sudah menyetujui pembagian tugas di PRD ini.
- Tenggat pengumpulan akhir yang tercatat adalah **20 Desember 2026**.
- Styling frontend menggunakan **Tailwind CSS**, meneruskan stack frontend UTS.
- Rilis production berjalan dengan frontend dan backend di Vercel serta database Neon PostgreSQL. Rilis ini menerapkan tujuh migrasi, termasuk `GiveawayBookmark` dan `PlayerProfile`.

## Link production

| Layanan | Link | Status |
| --- | --- | --- |
| Frontend | [Gamer Wallet TZY](https://gamer-wallet-tzy.vercel.app/) · [Login](https://gamer-wallet-tzy.vercel.app/login) | Registrasi dan login teruji. Home menampilkan feed aktual, ringkasan Groq, serta pemulihan Wishlist. |
| Detail Game dan Wishlist | [Portal 2](https://gamer-wallet-tzy.vercel.app/game/36) · [Wishlist](https://gamer-wallet-tzy.vercel.app/wishlist) | Portal 2 ditemukan dari Cari Game dan disimpan lewat Detail Game. Catatan bertahan setelah halaman dimuat ulang dan saran Groq tampil. |
| Budget Planner | [Budget Planner](https://gamer-wallet-tzy.vercel.app/budget) | Mengambil Portal 2 dari Wishlist akun. Rencana bertahan setelah halaman dimuat ulang dan penjelasan Groq tampil. |
| Backend | [Health check](https://project-uqkk5.vercel.app/api/v1/health) | HTTP 200. API versi 1 tersedia melalui `/api/v1`. |
| Dokumentasi API | [Swagger](https://project-uqkk5.vercel.app/docs) · [OpenAPI JSON](https://project-uqkk5.vercel.app/docs-json) | HTTP 200. Mencakup 24 path, termasuk akun, profil, Home, Wishlist, preset, Budget Planner, Game Gratis, dan Kontak. |
| Database | Neon PostgreSQL, region Singapura | Tujuh migrasi Prisma terverifikasi, termasuk dua migrasi baru untuk bookmark giveaway dan profil. |

## Tujuan dan ruang lingkup

Gamer Wallet TZY membantu gamer PC Indonesia membandingkan harga dalam rupiah, menyimpan game yang diincar, merencanakan tabungan, dan menemukan giveaway aktif. Versi akhir mempertahankan frontend UTS (React, Vite, Tailwind, React Router) dan menambahkan backend REST, akun, penyimpanan PostgreSQL, serta bantuan LLM pada fitur yang relevan. Pengunjung tetap dapat membuka katalog, Detail Game, dan Game Gratis tanpa login. Login diperlukan untuk menyimpan data pribadi dan memakai bantuan LLM.

Versi akhir mencakup Home, Cari Game, Detail Game, Game Gratis, Wishlist, Budget Planner, Kontak/Tentang, dan 404, serta Register, Login, dan pengaturan profil. Pembelian tetap terjadi di toko melalui tautan resmi dari penyedia data. Pembayaran, notifikasi harga, dan integrasi akun toko berada di luar lingkup.

## Audit terhadap spesifikasi pengumpulan

Spesifikasi membagi nilai menjadi **20% kelompok** (Git, laporan, integrasi) dan **80% individu** (Git, backend, frontend, testing, keamanan, optimasi, deployment, dan integrasi LLM). Checklist individu mencantumkan REST, CRUD lewat Prisma, validasi DTO dan sanitasi, error handling, testing, serta implementasi fitur LLM. Checklist kelompok mencantumkan autentikasi dan otorisasi JWT, Swagger/OpenAPI, CORS dan variabel lingkungan, optimasi, deployment production, serta integrasi LLM.

| Aspek | Kondisi di repo saat audit | Yang diperlukan untuk pengumpulan |
| --- | --- | --- |
| Git kelompok dan individu | Riwayat PR dan merge tersedia, termasuk PR #18 untuk verifikasi rilis Wishlist. | Lengkapi referensi commit dan PR tiap anggota di laporan akhir. |
| Frontend UTS | UI akun/profil, feed Home serta ringkasan Groq, Cari Game, Wishlist, Budget Planner, Game Gratis, dan Kontak tersedia. | QA sembilan rute lulus pada viewport HP dan laptop. |
| REST, backend, dan database | NestJS, Prisma, dan Neon berjalan. CRUD `WishlistItem`, `SearchPreset`, `BudgetPlan`, `ContactTicket`, `PlayerProfile`, dan `GiveawayBookmark` tersedia. | Bukti CRUD dan peran tercatat di dokumentasi API serta laporan kelompok. |
| Validasi, sanitasi, dan error | Validasi DTO dan status HTTP terverifikasi. Skenario kegagalan provider diuji dengan mock. Home diuji pulih dari simulasi Wishlist 503. | Hasil uji dicatat di [dokumentasi API](./API-SPEC.md#verifikasi-production-31-desember-2026). |
| Autentikasi, otorisasi, dan keamanan | Login, isolasi akun Wishlist/Budget/Bookmark, serta akses pemilik dan admin Kontak lulus di production. | Tinjau temuan audit dependensi npm berlevel tinggi dan kritis sebagai pekerjaan pemeliharaan. |
| Testing | Build frontend/backend, lint, 103 tes Jest backend, dan 12 tes Budget Planner lulus. QA sembilan rute pada viewport 1440 × 900 dan 390 × 844 lulus. | Hasil dicatat di laporan QA kelompok dan [dokumentasi API](./API-SPEC.md#verifikasi-production-31-desember-2026). |
| Dokumentasi dan laporan | Swagger 24 path, panduan setup dan rilis di README, bukti Rifky, serta [laporan QA kelompok (PDF)](./Laporan-QA-dan-Integrasi-Kelompok-Gamer-Wallet-TZY.pdf) tersedia. | [PR #35](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/35) mencatat verifikasi production dan pengukuran cache. |
| Optimasi | Pencarian memakai debounce, kurs dan feed memakai cache. Dua percobaan tambah Wishlist yang sama memicu satu panggilan CheapShark. | Empat sampel feed production tercatat. Median tiga permintaan dengan edge HIT adalah 107 ms. |
| Deployment | Frontend dan backend Vercel dengan tujuh migrasi Neon. Health check, Swagger, Home, dan fitur akun terverifikasi. | Link production dan versi kode yang diuji tercatat di atas. |
| LLM | Groq terverifikasi di production untuk Home, filter pencarian, Wishlist, Budget Planner, rekomendasi giveaway, dan draf Kontak. | Mock kegagalan provider melengkapi hasil live, termasuk fallback draf Kontak. |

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
- **Deployment:** frontend dan backend berjalan di Vercel, dengan Neon untuk PostgreSQL. Rilis terbaru memakai Vercel CLI pada proyek yang sudah ada. Frontend memakai rewrite SPA untuk halaman akun dan meneruskan `/api/v1` ke backend dari domain yang sama. Simpan `DATABASE_URL`, `JWT_SECRET`, dan `GROQ_API_KEY` di environment backend. Terapkan migrasi Prisma dan periksa build sebelum mempromosikan domain production. Kedua proyek Vercel memerlukan rilis terpisah setelah perubahan kode di-push.

## Pembagian tugas dan status per anggota

Setiap anggota bertanggung jawab atas satu alur CRUD dari frontend, satu fitur LLM yang bisa didemokan, dan bagian dari bukti kelompok. Kolom selesai mencatat implementasi yang sudah masuk `main`. Verifikasi production dicantumkan pada modul yang sudah diuji.

| Anggota | Selesai | Masih tersisa | Tiket |
| --- | --- | --- | --- |
| **Rifky** | Detail Game, Wishlist akun, catatan, dan prioritas Groq. Demo production dua akun sampai Budget Planner lulus. | Bukti uji tersedia di laporan kontribusi dan laporan kelompok. | [#21 · selesai](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/21) |
| **Affan** | Cari Game, debounce, CRUD preset, dan filter Groq. Filter serta CRUD lulus di API production. | Bukti rilis tercatat di dokumentasi API dan laporan kelompok. | [#22 · selesai](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/22) |
| **Raken** | Auth, UI akun, CRUD profil, dan Home dengan feed serta ringkasan Groq melalui [PR #34](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/34). | Home, login, dan CRUD profil lulus di production. | [#19 · selesai](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/19) |
| **Ibnu** | Budget Planner memakai Wishlist akun. Simpan rencana, muat ulang, penjelasan Groq, serta pemisahan dua akun lulus di production. | Endpoint Budget Planner tampil di Swagger. | [#20 · selesai](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/20) |
| **Fattan** | Feed GamerPower, cache, bookmark, dan rekomendasi Groq. CRUD bookmark, isolasi akun, dan saran dari feed aktif lulus di production. | Hasil pengukuran cache dan pengujian kegagalan provider tercatat. | [#23 · selesai](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/23) |
| **Rosa** | Kontak, CRUD tiket, peran pemilik/admin, draf Groq serta fallback, dan QA rilis. | QA HP/laptop, Swagger, dan laporan kelompok selesai. | [#24 · selesai](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/24) |

Path API di tabel relatif terhadap `/api/v1`. Setiap pemilik modul mendokumentasikan endpoint-nya di Swagger, menguji modulnya di production, dan melampirkan bukti untuk laporan. Raken mencatat konfigurasi deployment bersama di README. Rosa menggabungkan hasil QA dan laporan kelompok.

### Status tugas Rifky

- **Sudah masuk `main`.** Integrasi Wishlist dan Detail Game [PR #8](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/8), CRUD Wishlist serta migrasi data lokal [PR #10](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/10), prioritas pembelian dengan Groq [PR #13](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/13), dan Swagger serta tujuh tes khusus Wishlist [PR #18](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/18).
- **Verifikasi lokal di `d6754cb`.** Build frontend dan backend lulus, dengan 25 tes Jest lulus. Uji dua akun pada database sementara memverifikasi CRUD, input salah (400), tanpa sesi (401), akses ke item akun lain (404), dan duplikasi (409). Penambahan duplikat tidak memicu panggilan CheapShark tambahan, dan 10 dari 11 game milik akun dikirim ke Groq tiruan.
- **Demo integrasi lokal.** Portal 2 ditemukan dari Cari Game, disimpan lewat Detail Game, dan catatannya tetap tampil setelah Wishlist dimuat ulang. Tombol **Minta saran** menerima HTTP 200 dari API Wishlist yang memakai Groq langsung. Integrasi sampai Budget Planner sudah teruji di API. Langkah demo dan pemeriksaan status HTTP ada di [dokumentasi API](./API-SPEC.md).

### Bukti uji production tiket #21

Demo 31 Desember 2026 memakai UI akun Raken dan integrasi Budget Planner Ibnu. Rilis dari [`93fe030`](https://github.com/RifkyALB168/Gamer-Wallet-TZY/commit/93fe0307cfdb308078b206ca77989a0eae022f58) terverifikasi di kedua domain production. [PR #33 — UI akun](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/33) · [PR #26 — Budget Planner](https://github.com/RifkyALB168/Gamer-Wallet-TZY/pull/26)

| Skenario | Hasil teramati |
| --- | --- |
| Daftar dan login | Registrasi HTTP 201, logout dari UI, lalu login HTTP 200. |
| Cari Game dan Detail Game | Pencarian Portal 2 dan tombol **Detail Harga** membuka `/game/36`. |
| Wishlist dan catatan | Tambah game HTTP 201, simpan catatan HTTP 200. Catatan tetap tampil setelah halaman dimuat ulang. |
| Prioritas Wishlist lewat Groq | HTTP 200. Portal 2, harga tersimpan, dan alasan rekomendasi tampil di UI. |
| Budget Planner dan Groq | Rencana dari Wishlist HTTP 201 dan bertahan setelah halaman dimuat ulang. Total Rp36.817 dengan tabungan Rp50.000 per bulan menghasilkan estimasi satu bulan. Penjelasan Groq HTTP 200 dan memakai angka yang sama. |
| Pemisahan dua akun | Wishlist akun kedua kosong. Membaca item Wishlist maupun rencana Budget akun pertama dari akun kedua sama-sama HTTP 404. |

**Wishlist production** menampilkan Portal 2, catatan yang tersimpan, dan saran Groq.

![Wishlist production dengan saran Groq dan catatan Portal 2](./evidence/issue-21/wishlist-production.png)

**Budget Planner production** menampilkan Portal 2 dari Wishlist, rencana tersimpan, dan penjelasan Groq.

![Budget Planner production dengan rencana dan penjelasan Groq](./evidence/issue-21/budget-planner-production.png)

## Milestone dan dependensi

1. **Fondasi dan rilis production selesai.** NestJS, JWT, Groq, tujuh migrasi Neon, dan rilis Vercel `93fe030` tersedia.
2. **Integrasi alur #21 selesai.** Login, Cari Game, Detail Game, Wishlist, Groq, dan Budget Planner diuji dari UI production. Persistensi data dan pemisahan akun terverifikasi.
3. **Verifikasi modul tim selesai.** Home, profil, preset, bookmark, dan Kontak diuji di production. Provider yang gagal disimulasikan melalui tes lokal.
4. **Bukti QA kelompok tersedia.** Status tiap anggota, contoh HTTP, hasil pengukuran cache, screenshot, dan link PR disatukan dalam laporan kelompok.

## Bukti yang harus dikumpulkan

**Kelompok (20%).** Link repo serta riwayat PR, laporan berisi pembagian kerja dan integrasi tiap modul, link frontend/backend/Swagger, bukti migrasi database dan alur production tanpa membocorkan kredensial, serta hasil build, lint, tes, dan pengukuran optimasi. Dalami QA UI dengan checklist `RUBRIK-Penilaian.md` yang sudah ada.

**Individu (80%).** Per anggota, cantumkan link commit/PR, penjelasan resource CRUD dan UI-nya, hasil tes Jest, contoh 400/401/403 atau 404 yang relevan, bukti satu optimasi yang terukur, dan screenshot/demo fitur LLM yang berjalan di production. Pengujian modul minimal mencakup CRUD berhasil, input salah, pengunjung tanpa sesi, akses lintas akun, serta keluaran LLM valid dan kegagalan provider dengan mock. Screenshot/API output yang dipakai sebagai bukti harus memakai akun dan data demo.

Pertahankan kebiasaan proyek memakai branch per fitur dan review anggota lain sebelum merge. Minimal tiga commit bermakna per anggota dan 15 commit total tetap menjadi target internal dari PRD lama. Konfirmasi format laporan resmi dan kanal pengumpulan saat panduan kelas tersedia.
