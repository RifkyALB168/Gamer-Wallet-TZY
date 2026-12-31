# Dokumentasi API Gamer Wallet TZY

Jalankan backend dari folder `server/` sesuai petunjuk [README backend](../../server/README.md). Dengan port default, buka [Swagger lokal](http://localhost:3000/docs). Skema yang dapat diimpor ke Swagger atau Postman tersedia di [OpenAPI JSON](http://localhost:3000/docs-json).

## Demo integrasi

1. Buat dua akun demo melalui [Register](https://gamer-wallet-tzy.vercel.app/register), lalu masuk melalui [Login](https://gamer-wallet-tzy.vercel.app/login).
2. Buka **Cari Game** dan pilih satu game untuk masuk ke **Detail Game**. Bandingkan penawaran toko dan simpan game ke Wishlist.
3. Buka **Wishlist**, cek harga dalam rupiah, ubah catatan, lalu muat ulang untuk memastikan perubahan tersimpan. Klik **Minta saran** dengan Groq aktif.
4. Buka [Budget Planner](https://gamer-wallet-tzy.vercel.app/budget). Pastikan game dari Wishlist akun ikut dihitung. Simpan rencana, muat ulang, lalu buka penjelasan Groq pada rencana tersebut.
5. Gunakan **Authorize** di Swagger untuk mencoba tambah game yang sama sebagai akun pertama (409). Ganti token ke akun kedua lalu coba baca, ubah, dan hapus ID item akun pertama (404). Lepas token dan cek bahwa daftar menghasilkan 401.
6. Dari akun pertama, hapus item dan cek daftar. Simpan screenshot Wishlist, hasil **Minta saran**, dan status HTTP untuk laporan.

## Game Gratis

Kontrak endpoint ada di [README backend](../../server/README.md#game-gratis) dan Swagger bagian **Game Gratis**.

### Demo

1. Buka **Game Gratis** tanpa login. Daftar dan filter tetap tampil, sedangkan tombol bookmark dan rekomendasi tidak muncul.
2. Masuk dengan akun demo, tekan **Simpan bookmark**, ubah statusnya menjadi **Sudah diklaim**, lalu muat ulang halaman untuk memastikan perubahan tersimpan.
3. Pilih platform dan tekan **Minta rekomendasi** dengan Groq aktif. Giveaway yang sudah diklaim tidak ikut disarankan.
4. Di Swagger, simpan giveaway yang sama lagi (409), akses ID bookmark dari akun kedua (404), kirim status asal (400), dan lepas token (401).

### Pengukuran cache feed

Diukur 29 Desember 2026 di komputer lokal dengan GamerPower asli dan 123 giveaway aktif, melalui `GET /api/v1/giveaways`.

| Kondisi | Waktu respons |
| --- | --- |
| `MISS` (1 permintaan pertama) | 175,6 ms |
| `HIT` (median 20 permintaan berurutan) | 1,8 ms |

Selama 10 menit, seluruh permintaan `HIT` tidak memanggil GamerPower. Angka di production akan berbeda karena jaringan dan jumlah instance.

### Hasil uji lokal

Uji dengan dua akun pada database PostgreSQL sementara memverifikasi CRUD, 400, 401, 404 lintas akun, dan 409. Kegagalan GamerPower dan Groq diuji dengan respons tiruan. Tes mencakup `502` untuk kegagalan upstream, `504` untuk timeout, serta penggunaan cache lama saat GamerPower gagal dalam jendela fallback.

## Swagger Budget Planner dan Kontak

[Swagger production](https://project-uqkk5.vercel.app/docs) mendokumentasikan autentikasi Bearer, format masukan, status HTTP, dan bentuk respons untuk kedua modul.

- Budget Planner memakai `POST /api/v1/budget-plans` untuk menyimpan rencana dari Wishlist akun dan `POST /api/v1/budget-plans/ai/explain` untuk menjelaskan rencana yang tersimpan.
- Kontak memakai `POST /api/v1/contact-tickets/ai/draft` untuk menyusun draf dari kategori dan ringkasan masalah. Respons `source` menunjukkan apakah draf berasal dari Groq (`llm`) atau template (`fallback`).
- Pemilik tiket dapat mengubah dan menghapus tiket berstatus `OPEN`. Perubahan status melalui `PATCH /api/v1/contact-tickets/{id}/status` memerlukan peran `ADMIN`.

## Verifikasi production 31 Desember 2026

Pengujian dilakukan pada rilis kode [`075f292`](https://github.com/RifkyALB168/Gamer-Wallet-TZY/commit/075f292f30a3d9fd81444244d70cef8d13391279). [Frontend](https://gamer-wallet-tzy.vercel.app/) · [Swagger](https://project-uqkk5.vercel.app/docs) · [OpenAPI JSON](https://project-uqkk5.vercel.app/docs-json)

| Area | Hasil |
| --- | --- |
| Home | Delapan kartu diskon dan feed 117 giveaway tampil. Ringkasan Groq HTTP 200. Respons Wishlist 503 disimulasikan di browser, lalu tombol **Muat ulang Wishlist** memulihkan daftar melalui API production dengan HTTP 200. |
| Profil dan preset | CRUD profil serta preset lulus. Filter Groq untuk Portal 2 di Steam membalas HTTP 200, dengan ID toko `1` dan harga maksimum Rp100.000. Input kosong ditolak HTTP 400. |
| Wishlist dan Budget Planner | Uji tiket #21 telah memverifikasi penyimpanan catatan setelah reload, Groq Wishlist dan Budget Planner, serta HTTP 404 untuk akses lintas akun. [Tiket #21](https://github.com/RifkyALB168/Gamer-Wallet-TZY/issues/21) |
| Kontak | Draf HTTP 201 dengan `source: llm`. Pemilik membuat, membaca, mengubah, dan menghapus tiket OPEN. Akun lain mendapat HTTP 404 dan pengguna biasa mendapat HTTP 403 saat mengubah status. Admin mengubah status ke IN_PROGRESS dan RESOLVED dengan HTTP 200. Pemilik mendapat HTTP 403 saat mencoba mengubah atau menghapus tiket yang telah diproses. Fallback template diuji dengan mock Groq. |
| Game Gratis | Simpan bookmark HTTP 201, ubah status HTTP 200, hapus HTTP 204. GET, PATCH, dan DELETE dengan akun lain masing-masing HTTP 404. Groq membalas HTTP 200 dengan tiga rekomendasi dari feed aktif. Giveaway yang sudah diklaim tidak ikut. |
| QA tampilan | Sembilan rute dibuka di Chrome pada viewport 1440 × 900 dan 390 × 844. Semua HTTP 200, tanpa overflow horizontal atau error JavaScript yang tidak tertangani. |
| Dokumentasi | Health check dan OpenAPI HTTP 200. Swagger memuat 24 path, termasuk Budget Planner dan Kontak. |

### Cache feed Game Gratis di production

Empat permintaan berurutan ke URL feed yang sama mengembalikan 117 giveaway. Cache aplikasi sudah hangat sebelum pengukuran. Durasi mencakup jaringan dan pembacaan respons.

| Permintaan | Durasi | Cache feed | Vercel edge |
| --- | ---: | --- | --- |
| 1 | 135 ms | HIT | MISS |
| 2 | 55 ms | HIT | HIT |
| 3 | 107 ms | HIT | HIT |
| 4 | 217 ms | HIT | HIT |

Median tiga permintaan dengan edge HIT adalah 107 ms.
