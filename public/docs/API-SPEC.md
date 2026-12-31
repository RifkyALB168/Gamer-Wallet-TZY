# Dokumentasi API Wishlist

Jalankan backend dari folder `server/` sesuai petunjuk [README backend](../../server/README.md). Dengan port default, buka [Swagger Wishlist](http://localhost:3000/docs). Skema yang dapat diimpor ke Swagger atau Postman tersedia di [OpenAPI JSON](http://localhost:3000/docs-json).

## Demo integrasi

1. Buat dua akun demo melalui [Register](https://gamer-wallet-tzy.vercel.app/register), lalu masuk melalui [Login](https://gamer-wallet-tzy.vercel.app/login).
2. Buka **Cari Game** dan pilih satu game untuk masuk ke **Detail Game**. Bandingkan penawaran toko dan simpan game ke Wishlist.
3. Buka **Wishlist**, cek harga dalam rupiah, ubah catatan, lalu muat ulang untuk memastikan perubahan tersimpan. Klik **Minta saran** dengan Groq aktif.
4. Buka [Budget Planner](https://gamer-wallet-tzy.vercel.app/budget). Pastikan game dari Wishlist akun ikut dihitung. Simpan rencana, muat ulang, lalu buka penjelasan Groq pada rencana tersebut.
5. Gunakan **Authorize** di Swagger untuk mencoba tambah game yang sama sebagai akun pertama (409). Ganti token ke akun kedua lalu coba baca, ubah, dan hapus ID item akun pertama (404). Lepas token dan cek bahwa daftar menghasilkan 401.
6. Dari akun pertama, hapus item dan cek daftar. Simpan screenshot Wishlist, hasil **Minta saran**, dan status HTTP untuk laporan.

Jika halaman login belum tersedia, pakai **Console** di tab frontend lokal untuk membuat sesi demo dengan access token dari respons register/login, lalu muat ulang. Gunakan hanya token akun demo di mesin sendiri.

```js
sessionStorage.setItem("gw:access-token", "<accessToken akun demo>");
location.reload();
```

# Dokumentasi API Game Gratis

Kontrak endpoint ada di [README backend](../../server/README.md#game-gratis) dan Swagger bagian **Game Gratis**.

## Demo

1. Buka **Game Gratis** tanpa login. Daftar dan filter tetap tampil, sedangkan tombol bookmark dan rekomendasi tidak muncul.
2. Masuk dengan akun demo, tekan **Simpan bookmark**, ubah statusnya menjadi **Sudah diklaim**, lalu muat ulang halaman untuk memastikan perubahan tersimpan.
3. Pilih platform dan tekan **Minta rekomendasi** dengan Groq aktif. Giveaway yang sudah diklaim tidak ikut disarankan.
4. Di Swagger, simpan giveaway yang sama lagi (409), akses ID bookmark dari akun kedua (404), kirim status asal (400), dan lepas token (401).

## Pengukuran cache feed

Diukur 29 Desember 2026 di komputer lokal dengan GamerPower asli dan 123 giveaway aktif, melalui `GET /api/v1/giveaways`.

| Kondisi | Waktu respons |
| --- | --- |
| `MISS` (1 permintaan pertama) | 175,6 ms |
| `HIT` (median 20 permintaan berurutan) | 1,8 ms |

Selama 10 menit, seluruh permintaan `HIT` tidak memanggil GamerPower. Angka di production akan berbeda karena jaringan dan jumlah instance.

## Hasil uji lokal

Uji dengan dua akun pada database PostgreSQL sementara memverifikasi CRUD, 400, 401, 404 lintas akun, dan 409. Kegagalan GamerPower dan Groq disimulasikan: feed dan rekomendasi membalas 502, sedangkan daftar bookmark tetap dapat dibuka. Rekomendasi diuji dengan Groq tiruan. Verifikasi dengan Groq langsung dan production belum dilakukan.

## Swagger Budget Planner dan Kontak

[Swagger production](https://project-uqkk5.vercel.app/docs) mendokumentasikan autentikasi Bearer, format masukan, status HTTP, dan bentuk respons untuk kedua modul.

- Budget Planner memakai `POST /api/v1/budget-plans` untuk menyimpan rencana dari Wishlist akun dan `POST /api/v1/budget-plans/ai/explain` untuk menjelaskan rencana yang tersimpan.
- Kontak memakai `POST /api/v1/contact-tickets/ai/draft` untuk menyusun draf dari kategori dan ringkasan masalah. Respons `source` menunjukkan apakah draf berasal dari Groq (`llm`) atau template (`fallback`).
- Pemilik tiket dapat mengubah dan menghapus tiket berstatus `OPEN`. Perubahan status melalui `PATCH /api/v1/contact-tickets/{id}/status` memerlukan peran `ADMIN`.
