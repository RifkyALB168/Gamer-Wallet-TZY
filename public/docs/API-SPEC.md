# Dokumentasi API Wishlist

Jalankan backend dari folder `server/` sesuai petunjuk [README backend](../../server/README.md). Dengan port default, buka [Swagger Wishlist](http://localhost:3000/docs). Skema yang dapat diimpor ke Swagger atau Postman tersedia di [OpenAPI JSON](http://localhost:3000/docs-json).

## Demo integrasi

1. Buat dua akun demo lewat `POST /api/v1/auth/register`. Gunakan token akun pertama untuk masuk ke sesi frontend.
2. Buka **Cari Game** dan pilih satu game untuk masuk ke **Detail Game**. Bandingkan penawaran toko dan simpan game ke Wishlist.
3. Buka **Wishlist**, cek harga dalam rupiah, ubah catatan, lalu muat ulang untuk memastikan perubahan tersimpan. Klik **Minta saran** dengan Groq aktif.
4. Coba `POST /api/v1/budget-plans` dengan token akun pertama dan `{"monthlyIdr":100000}`. Cek bahwa `totalIdr` dihitung dari Wishlist akun itu. Demo dari halaman **Budget Planner** menunggu integrasi UI Ibnu. Halaman itu saat ini memakai data mock.
5. Gunakan **Authorize** di Swagger untuk mencoba tambah game yang sama sebagai akun pertama (409). Ganti token ke akun kedua lalu coba baca, ubah, dan hapus ID item akun pertama (404). Lepas token dan cek bahwa daftar menghasilkan 401.
6. Dari akun pertama, hapus item dan cek daftar. Simpan screenshot Wishlist, hasil **Minta saran**, dan status HTTP untuk laporan.

Jika halaman login belum tersedia, pakai **Console** di tab frontend lokal untuk membuat sesi demo dengan access token dari respons register/login, lalu muat ulang. Gunakan hanya token akun demo di mesin sendiri.

```js
sessionStorage.setItem("gw:access-token", "<accessToken akun demo>");
location.reload();
```
