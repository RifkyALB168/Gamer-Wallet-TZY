# Gamer Wallet TZY API

## Menjalankan backend

1. Dari folder `server/`, jalankan `npm ci`.
2. Salin `.env.example` ke `.env`. Isi `DATABASE_URL` dengan URL database PostgreSQL pengembangan dan `JWT_SECRET` dengan secret acak minimal 32 byte. Atur `CORS_ORIGINS` jika frontend memanggil API langsung (tanpa proxy Vite).
3. Jalankan `npm run db:migrate`, lalu `npm run build` dan `npm start`.

API tersedia di `http://localhost:3000/api/v1` dengan port default. Gunakan database pengembangan yang kosong untuk migrasi pertama.

Swagger untuk Auth, Health, Profiles, Wishlist, dan Game Gratis tersedia di `http://localhost:3000/docs` dan skema OpenAPI tersedia di `http://localhost:3000/docs-json`. Ambil access token dari register atau login, lalu tempel token di tombol **Authorize**.

> Migrasi `20261212000000_auth_user_credentials` menghapus akun lama yang dibuat tanpa email/password (beserta wishlist-nya) karena akun tersebut tidak bisa login.

### Variabel lingkungan

| Nama | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | URL PostgreSQL (Neon di production). |
| `JWT_SECRET` | Ya | Secret acak minimal 32 byte. |
| `JWT_TTL_SECONDS` | Tidak | Masa berlaku access token, 60-86400 detik. Default 900. |
| `CORS_ORIGINS` | Production | Origin frontend yang diizinkan, dipisah koma, misalnya `https://gamer-wallet-tzy.vercel.app`. Origin lain tidak mendapat header CORS. |
| `TRUST_PROXY_HOPS` | Tidak | Jumlah proxy di depan aplikasi untuk membaca IP asli pada rate limit. Default 1 (Render). |
| `PORT` | Tidak | Default 3000. |

## Fondasi bersama

### Format error

Semua error memakai bentuk `{ "code": string, "message": string, "details"?: unknown }`. Error validasi DTO memakai `code: "VALIDATION_ERROR"` dan `details: [{ "field": "email", "messages": ["Email tidak valid."] }]`. Kode lain mengikuti status: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `TOO_MANY_REQUESTS`, `BAD_GATEWAY`, `INTERNAL_ERROR`. Modul boleh mengirim kode sendiri, misalnya `throw new ConflictException({ code: "WISHLIST_DUPLICATE", message: "..." })`. Error tak terduga menjadi 500 tanpa detail internal, dan isi request tidak pernah dicatat.

### Autentikasi

| Method dan path | Body | Respons berhasil |
| --- | --- | --- |
| `POST /auth/register` | `{"email":"demo@example.com","password":"minimal8karakter"}` | 201 dan sesi |
| `POST /auth/login` | sama seperti register | 200 dan sesi |
| `GET /auth/me` | (Bearer token) | 200 dan `{ id, email, role, createdAt }` |

Sesi berbentuk `{ accessToken, tokenType: "Bearer", expiresIn, user: { id, email, role, createdAt } }`. Email dirapikan (trim, huruf kecil). Password 8-72 karakter dan disimpan sebagai hash scrypt dengan salt acak. Email ganda menghasilkan 409, kredensial salah menghasilkan 401 dengan pesan yang sama untuk email tidak terdaftar maupun password salah. Field selain `email` dan `password` (misalnya `role`) ditolak dengan 400.

### Guard untuk modul lain

```ts
@Controller("profiles")
@UseGuards(JwtAuthGuard)              // 401 jika token hilang/tidak valid
export class ProfilesController {
  @Get("me")
  me(@Req() req: AuthenticatedRequest) {
    return this.service.find(req.user.id); // identitas selalu dari token
  }

  @Patch(":id/status")
  @UseGuards(AdminGuard)              // 403 untuk non-admin, dipasang setelah JwtAuthGuard
  updateStatus() { /* ... */ }
}
```

Impor `AuthModule` ke modul fitur. `req.user` berisi `{ id, role }` yang dibaca dari database pada setiap request, jadi perubahan role langsung berlaku.

### Role admin

Role admin tidak bisa ditetapkan lewat HTTP. Setelah akun mendaftar, jalankan dari `server/` (dengan `DATABASE_URL` mengarah ke database tujuan):

```bash
npm run build
npm run admin:set-role -- admin@example.com ADMIN
```

Gunakan `USER` untuk mencabut role admin.

### Rate limit, CORS, dan health check

- Batas umum 100 permintaan per menit per IP. `POST /auth/register` dan `POST /auth/login` dibatasi 10 per menit per IP. Batas terlampaui menghasilkan 429 `TOO_MANY_REQUESTS`. Endpoint lain dapat memperketat dengan `@Throttle({ default: { limit, ttl } })`, misalnya untuk endpoint LLM.
- CORS hanya mengizinkan origin di `CORS_ORIGINS`, method `GET/POST/PATCH/DELETE`, dan header `Authorization`, `Content-Type`, `Accept`. Token dikirim lewat header, bukan cookie.
- `GET /health` mengembalikan `{ "status": "ok" }` jika database dapat dihubungi, atau 503 tanpa detail internal. Gunakan path `/api/v1/health` sebagai health check di Render.

## Profil pemain

Satu akun memiliki paling banyak satu profil, jadi resource diakses lewat `/profiles/me` dan identitas selalu diambil dari token. Semua endpoint memerlukan `Authorization: Bearer <access-token>`.

| Method dan path | Body | Respons berhasil |
| --- | --- | --- |
| `POST /profiles` | `{"displayName":"Raken","preferredPlatforms":["steam","gog"],"maxPriceIdr":250000}` | 201 dan profil |
| `GET /profiles/me` | | 200 dan profil |
| `PATCH /profiles/me` | field yang ingin diubah, misalnya `{"maxPriceIdr":null}` | 200 dan profil setelah diubah |
| `DELETE /profiles/me` | | 204 |
| `POST /profiles/ai/home-summary` | | 200 dan ringkasan AI untuk deal & giveaway aktif Home |

Profil berbentuk `{ id, displayName, preferredPlatforms, maxPriceIdr, createdAt, updatedAt }`, tanpa `userId` atau email.

- `displayName`: 2-40 karakter. Spasi dirapikan, sedangkan karakter kontrol, `<`, dan `>` ditolak.
- `preferredPlatforms`: opsional, tanpa duplikat, dari `pc`, `steam`, `epic-games-store`, `gog`, `ubisoft`, `origin`, `battlenet`, `itchio` (slug GamerPower). Huruf besar diubah menjadi kecil.
- `maxPriceIdr`: opsional, bilangan bulat rupiah 1.000-50.000.000. Kirim `null` untuk menghapus batas.

Profil kedua untuk akun yang sama menghasilkan 409. Profil yang belum dibuat menghasilkan 404, sehingga akun lain juga hanya melihat 404 untuk profil miliknya sendiri. Field asing seperti `userId` ditolak dengan 400. Menghapus akun ikut menghapus profilnya.

**Ringkasan Home (AI).** `POST /profiles/ai/home-summary` mengambil maksimal 6 deal teratas CheapShark (dengan cache memori 10 menit dan fallback stale 1 jam) serta maksimal 6 giveaway aktif GamerPower, lalu meringkasnya lewat Groq. Jika akun memiliki profil, hanya `preferredPlatforms` dan `maxPriceIdr` yang ikut dikirim (tanpa email, nama, atau `userId`). Jika salah satu feed gagal, feed yang tersedia tetap diringkas; jika keduanya gagal, respons menjadi 502. Judul, harga, dan tautan sorotan selalu diambil dari data server, dan ID di luar kandidat ditolak dengan 502.

## Wishlist

Setiap request memakai `Authorization: Bearer <access-token>`. Token diterbitkan oleh `POST /auth/register` dan `POST /auth/login`. Konfigurasi bersama memakai HS256, issuer `gamer-wallet-tzy-api`, audience `gamer-wallet-tzy-web`, dan masa berlaku `JWT_TTL_SECONDS` (default 15 menit). Guard memeriksa token, UUID akun pada `sub`, dan keberadaan akun pada setiap request.

| Method dan path | Body | Respons berhasil |
| --- | --- | --- |
| `POST /wishlist-items` | `{"gameId":"150036","note":"Tunggu diskon"}` (catatan opsional) | 201 dan item baru |
| `GET /wishlist-items` | | 200 dan daftar item |
| `GET /wishlist-items/:id` | | 200 dan satu item |
| `PATCH /wishlist-items/:id` | `{"note":"Prioritas"}` (`""` mengosongkan catatan) | 200 dan item setelah diubah |
| `DELETE /wishlist-items/:id` | | 204 |
| `POST /wishlist-items/ai/priorities` | | 200 dan `{ gameId, title, priceUsd, reason }` |

`:id` adalah UUID item wishlist, sedangkan `gameId` adalah ID CheapShark dalam bentuk string. Server mengambil judul, sampul, dan harga termurah dalam USD dari CheapShark saat item dibuat. Catatan disimpan sebagai teks dengan panjang maksimal 500 karakter.

Request di luar kontrak menghasilkan 400. Token yang hilang, tidak valid, kedaluwarsa, atau mengacu ke akun yang sudah dihapus menghasilkan 401. Item yang tidak ada atau milik akun lain sama-sama menghasilkan 404. Query hanya memakai ID akun dari token. Respons daftar dan detail dikirim dengan `Cache-Control: private, no-store`.

Penambahan game yang sama dua kali pada satu akun menghasilkan 409. Saat CheapShark gagal, penambahan menghasilkan 502 dan item tidak tersimpan.

Saran prioritas memakai maksimal 10 game terbaru milik akun dengan harga USD tersimpan. Wishlist kosong menghasilkan 400. Cek status penolakan provider di bagian Service LLM bersama.

## Game Gratis

| Method dan path | Body | Respons berhasil |
| --- | --- | --- |
| `GET /giveaways` (publik) | | 200 dan daftar giveaway aktif |
| `POST /giveaway-bookmarks` | `{"giveawayId":609}` | 201 dan bookmark baru berstatus `SAVED` |
| `GET /giveaway-bookmarks` | | 200 dan daftar bookmark akun |
| `GET /giveaway-bookmarks/:id` | | 200 dan satu bookmark |
| `PATCH /giveaway-bookmarks/:id` | `{"status":"CLAIMED"}` (`SAVED`, `CLAIMED`, atau `SKIPPED`) | 200 dan bookmark setelah diubah |
| `DELETE /giveaway-bookmarks/:id` | | 204 |
| `POST /giveaway-bookmarks/ai/picks` | `{"platform":"steam","type":"game"}` (keduanya opsional) | 200 dan 1-3 giveaway dengan `reason` |

**Feed.** Server mengambil daftar dari GamerPower dengan timeout 5 detik dan menyimpannya di memori selama 10 menit. Permintaan yang datang bersamaan memakai satu panggilan. Jika GamerPower gagal, data lama dipakai paling lama satu jam sejak diambil, lalu GamerPower dicoba lagi setelah satu menit. Tanpa data lama, respons menjadi 502 atau 504. Header `X-Feed-Cache` berisi `HIT`, `MISS`, atau `STALE`. Cache berlaku per instance dan kosong saat server restart. Giveaway yang sudah melewati tanggal berakhir (dibaca sebagai UTC) tidak ditampilkan.

**Bookmark.** Semua endpoint bookmark memerlukan Bearer token. Judul, harga, dan tautan disalin dari feed server, sehingga body hanya berisi `giveawayId`. Giveaway di luar feed aktif menghasilkan 404, duplikasi 409, dan bookmark milik akun lain 404. Bookmark tetap tersimpan setelah giveaway berakhir.

**Rekomendasi.** Groq menerima maksimal 12 giveaway terbaru yang cocok dengan filter, tanpa giveaway yang sudah ditandai `CLAIMED` atau `SKIPPED` oleh akun. Tanpa kandidat, respons menjadi 400 dan Groq tidak dipanggil. ID di luar kandidat ditolak dengan 502. Status kegagalan lain ada di bagian Service LLM bersama.

**Proxy lama.** Frontend tidak lagi memakai `/api/gamerpower`. File `api/gamerpower/[...path].js` dan proxy di `vite.config.js` bisa dihapus setelah frontend baru rilis di production dan berjalan normal.

Urutan rilis: jalankan `npm run db:migrate`, rilis backend, lalu rilis frontend.

## Integrasi frontend

Jalankan backend di port 3000, lalu jalankan `npm run dev` dari root repo. Vite meneruskan `/api/v1` ke backend. Di production, atur `VITE_API_BASE_URL` ke URL API yang berakhiran `/api/v1` dan izinkan origin frontend pada konfigurasi CORS backend.

Setelah login berhasil, panggil `setAccessToken(accessToken)` dari `src/services/authSession.js`. Panggil `clearAccessToken()` saat logout. Frontend menyimpan access token di `sessionStorage` untuk tab tersebut, membuang daftar lama saat sesi berubah, dan kembali ke status belum login saat API mengembalikan 401.

Impor Wishlist lama dimulai dari tombol **Impor** pada halaman Wishlist setelah login. Hanya ID game CheapShark yang dikirim ke server. Daftar lama di browser tetap tersedia, dan server mencegah game yang sama masuk dua kali dalam satu akun.

## Service LLM bersama

`LlmService` di `src/llm/` memanggil Groq untuk semua modul. Isi `GROQ_API_KEY` di `.env` (atau di environment Render). Tanpa key, backend tetap berjalan dan hanya fitur AI yang membalas 503. `GROQ_MODEL` harus mendukung [Structured Outputs mode strict](https://console.groq.com/docs/structured-outputs); nilai awalnya `openai/gpt-oss-20b`.

Tambahkan `LlmModule` ke `imports` modul, suntikkan `LlmService`, lalu panggil `generate` dari endpoint yang memakai `JwtAuthGuard`:

```ts
class ExplainDto {
  @IsString()
  @MaxLength(600)
  explanation!: string;
}

const result = await this.llm.generate({
  userId, // dari request.user.id
  name: "budget_explain",
  instructions: "Jelaskan hasil simulasi tabungan dalam bahasa Indonesia, maksimal 3 kalimat.",
  data: { totalIdr, monthlyIdr, months },
  schema: {
    type: "object",
    properties: { explanation: { type: "string" } },
    required: ["explanation"],
    additionalProperties: false,
  },
  output: ExplainDto,
});
```

- Semua field di `schema` wajib masuk `required`, dan setiap object wajib memakai `additionalProperties: false`. Untuk object bersarang di DTO, pakai `@ValidateNested()` dan `@Type()`.
- Kirim hanya data yang diperlukan, maksimal 12.000 karakter JSON. Jangan kirim email, password, token, catatan pribadi, atau isi tiket.
- Service memeriksa bentuk keluaran. Modul tetap harus memeriksa isinya, misalnya memastikan ID yang dipilih ada di data yang dikirim. Ambil harga dan tautan dari data aplikasi.
- Batas awal 20 permintaan per akun per jam untuk gabungan semua fitur AI, diatur lewat `LLM_REQUESTS_PER_HOUR`. Permintaan yang gagal di provider tetap dihitung. Hitungan disimpan di memori satu instance dan kembali nol saat server restart.

| Status | Penyebab |
| --- | --- |
| 429 | Batas permintaan akun tercapai |
| 502 | Groq gagal, tidak dapat dihubungi, atau keluarannya tidak valid |
| 503 | `GROQ_API_KEY` kosong atau kuota Groq habis |
| 504 | Groq tidak selesai dalam 8 detik |

## Tes

Jalankan `npm run build` untuk membuat Prisma Client, lalu `npm test`. Tes memakai respons tiruan dan dapat dijalankan tanpa menghubungi database atau Groq.
