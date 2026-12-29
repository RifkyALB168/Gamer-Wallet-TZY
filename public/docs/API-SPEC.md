# Spesifikasi API — Rencana Anggaran (Budget Plans)

Dokumen ini mendeskripsikan kontrak frontend untuk endpoint Budget Plans
backend (`budget-plans.controller.ts` di NestJS), ditambah kontrak sesi
untuk issue login #19. Status implementasi dicatat jujur di bawah:
endpoint backend sudah ada di repo backend, tetapi halaman ini belum
terverifikasi di production sampai backend terdeploy dan UI akun (#19) siap.

## Base URL

- Default frontend: `/api` (proxy Vite dev meneruskan `/api/budget-plans`
  ke backend lokal tanpa prefix).
- Override: `VITE_API_BASE_URL` (mis. `https://api.example.com/api`).
  Semua path di bawah ditambah ke base URL itu.

## Autentikasi dan sesi

Semua endpoint di bawah terproteksi JWT guard. `userId` diambil dari
token, tidak pernah dari body atau query. Rencana milik akun lain selalu
dibalas 404, bukan 403.

Sumber token di frontend adalah `src/services/authSession.js`:

- Kunci localStorage: `VEIL_TOKEN_141XX7D6`
- Nilai boleh berupa:
  - JWT mentah, mis. `eyJhbGciOi...`
  - JSON `{"token": "..."}` atau `{"accessToken": "..."}`
- Nilai kosong, rusak, atau bukan string dianggap belum masuk.
- Token dikirim sebagai header `Authorization: Bearer <token>`.

Kontrak untuk UI login (#19): tulis token ke kunci di atas sebelum
navigasi ke Budget Planner. Halaman ini hanya membaca; tidak ada UI
login di halaman ini. Tanpa token, simulasi lokal tetap jalan, tetapi
Simpan Rencana dan Penjelasan AI dinonaktifkan dengan pesan
"Masuk dulu untuk menyimpan rencana dan penjelasan AI."

## Kurs

- Sumber: Frankfurter `GET https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR`.
- Cache berada di level modul backend dengan TTL 1 jam.
- Bila provider gagal dan cache lama (sudah lewat 1 jam) masih ada,
  cache lama tetap dipakai (stale-on-failure). Bila tidak ada cache sama
  sekali, server membalas 502 "Kurs USD ke IDR sedang tidak bisa diambil."
- Pengukuran cache kurs di production belum dilakukan. Tidak ada angka
  hit rate atau latensi yang diklaim di dokumen ini. TTL 1 jam di atas
  adalah nilai konfigurasi di kode backend (`UMUR_CACHE_KURS_MS`), bukan
  hasil pengukuran.

## Endpoint

### POST /budget-plans

Membuat rencana baru dari snapshot seluruh wishlist akun. Server membaca
wishlist milik user dari token, mengambil kurs, menghitung
`totalIdr = round(sum(priceUsd) * rateUsdIdr)` (pembulatan sekali di
akhir) dan `months = ceil(totalIdr / monthlyIdr)`, dengan `months = 0`
bila wishlist kosong (total 0).

Body:

```json
{ "monthlyIdr": 100000, "name": "Wishlist Steam" }
```

- `monthlyIdr`: wajib, bilangan bulat, minimal 1.
- `name`: opsional, string, maksimal 80 karakter. String kosong atau
  hanya spasi disimpan sebagai `null`.

Respons 201: objek rencana tersimpan, termasuk `id`, `userId`, `name`
(atau `null`), `monthlyIdr`, `totalIdr`, `months`, `rateUsdIdr`,
`rateDate`, `createdAt`, dan `updatedAt`.

Frontend memvalidasi sebelum fetch: nominal bilangan bulat positif,
nama maksimal 80 karakter, dan wishlist kosong diblokir dengan pesan
"Wishlist masih kosong, tambahkan game dulu sebelum menyimpan rencana."
tanpa request apa pun.

### GET /budget-plans

Daftar rencana milik akun, terbaru dulu (`orderBy createdAt desc`).
Respons 200: array rencana. Header `Cache-Control: private, no-store`.

### GET /budget-plans/:id

Detail satu rencana. `:id` harus UUID v4.

Respons 200: objek rencana. Rencana milik akun lain atau tidak ada
membalas 404 "Rencana anggaran tidak ditemukan."

### PATCH /budget-plans/:id

Mengubah rencana. Snapshot wishlist dan kurs dihitung ulang setiap
update, jadi `totalIdr`, `months`, `rateUsdIdr`, dan `rateDate` pada
respons adalah nilai terbaru dari server, bukan hitungan ulang lokal.

Body (semua field opsional):

```json
{ "monthlyIdr": 150000, "name": "Nama baru" }
```

- `monthlyIdr`: bilangan bulat minimal 1 bila diberikan.
- `name`: maksimal 80 karakter bila diberikan. String kosong mengubah
  nama menjadi `null`; field yang tidak diberikan mempertahankan nama lama.

Respons 200: objek rencana terbaru.

### DELETE /budget-plans/:id

Menghapus rencana. Query menghapus hanya baris dengan `id` dan `userId`
yang cocok, sehingga rencana akun lain tidak ikut terhapus.

Respons 204 tanpa body. Rencana tidak ditemukan (atau milik akun lain)
membalas 404 "Rencana anggaran tidak ditemukan."

### POST /budget-plans/ai/explain

Meminta penjelasan AI untuk satu rencana tersimpan. Backend menyusun
prompt hanya dari angka yang sudah dihitung server (total, kurs,
nominal bulanan, jumlah bulan) dan meminta LLM menulis satu paragraf
bahasa Indonesia maksimal 600 karakter. Angka pada respons diambil dari
database, bukan di-parse dari teks LLM.

Body:

```json
{ "planId": "3ec9a4f0-1234-4abc-8def-0123456789ab" }
```

- `planId`: wajib, UUID v4.

Respons 200:

```json
{
  "explanation": "…maksimal 600 karakter…",
  "totalIdr": 300000,
  "monthlyIdr": 100000,
  "months": 3,
  "rateUsdIdr": 16000,
  "rateDate": "2026-12-29"
}
```

Header `Cache-Control: private, no-store`, status 200 (bukan 201).

Bila LLM membalas teks kosong setelah dibersihkan, atau provider AI
gagal, server membalas 502 "Layanan AI tidak mengirim penjelasan, coba
lagi." Frontend meneruskan pesan ini apa adanya dan tidak menampilkan
penjelasan lama.

## Kode status

| Status | Arti | Yang dilakukan frontend |
| --- | --- | --- |
| 200 | Berhasil (list, detail, update, explain) | Tampilkan data server |
| 201 | Rencana dibuat | Tampilkan data server, muat ulang daftar |
| 204 | Rencana dihapus, tanpa body | Muat ulang daftar |
| 400 | Validasi gagal (nominal bukan bilangan bulat positif, nama > 80 karakter, `planId`/`id` bukan UUID v4) | Validation lokal ditampilkan sebelum fetch; pesan server diteruskan bila tetap terjadi |
| 401 | Token tidak ada atau tidak valid | Simulasi lokal tetap jalan; simpan dan penjelasan dinonaktifkan dengan pesan masuk |
| 404 | Rencana tidak ditemukan atau milik akun lain | Pesan server ditampilkan apa adanya ("Rencana anggaran tidak ditemukan."), daftar tidak dikosongkan |
| 502 | Kurs tidak bisa diambil tanpa cache, atau LLM tidak mengirim penjelasan | Pesan server ditampilkan apa adanya dengan tombol coba lagi; pratinjau simulasi tidak berubah |

Pesan error server diteruskan ke UI tanpa diubah. Frontend tidak
memetakan ulang 404 lintas akun menjadi teks lain.

## Status verifikasi

- Backend: endpoint, DTO, snapshot wishlist, estimasi ceil, cache kurs
  1 jam dengan stale-on-failure, dan penjelasan Groq sudah ada di repo
  backend.
- Frontend: Budget Planner kini bersumber dari wishlist
  (`useWishlist()`) dan memanggil endpoint di atas lewat
  `src/services/budgetPlans.js`.
- Production: **belum terverifikasi**. Verifikasi simulasi, rencana
  tersimpan, dan Groq di production menunggu backend terdeploy dan UI
  akun (#19) siap. Pengukuran cache kurs production juga belum ada;
  angka 1 jam di dokumen ini adalah konfigurasi TTL, bukan pengukuran.
