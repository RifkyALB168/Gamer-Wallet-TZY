# Gamer Wallet TZY

Platform web untuk membantu gamer PC Indonesia membandingkan harga game dalam rupiah, menyimpan game incaran (Wishlist), merencanakan tabungan bulanan (Budget Planner), menemukan giveaway aktif (Game Gratis), serta mendapatkan ringkasan dan rekomendasi berbasis AI (Groq).

## Tautan Production

| Layanan | URL |
| --- | --- |
| Frontend | https://gamer-wallet-tzy.vercel.app/ |
| Backend API (v1) | https://project-uqkk5.vercel.app/api/v1 |
| Health Check | https://project-uqkk5.vercel.app/api/v1/health |
| Swagger UI | https://project-uqkk5.vercel.app/docs |
| OpenAPI JSON | https://project-uqkk5.vercel.app/docs-json |
| Database | Neon PostgreSQL (region Singapura) |

## Arsitektur & Tech Stack

- **Frontend (root repo):** React 19, Vite, Tailwind CSS v4, React Router v7.
- **Backend (`server/`):** Node.js (22/24), NestJS 11 + TypeScript, Prisma 7 + PostgreSQL, JWT (`HS256`), `class-validator`, `@nestjs/throttler`, Swagger/OpenAPI, Jest.
- **Penyedia Data Eksternal:** CheapShark (harga & diskon), GamerPower (giveaway aktif), Frankfurter ECB (kurs USD ke IDR).
- **LLM:** Groq API melalui `LlmService` bersama (`server/src/llm/`).

## Struktur Direktori

```text
.
├── src/                  # Aplikasi frontend React + Vite
│   ├── components/       # Komponen UI (Navbar, Footer, kartu, form, AI)
│   ├── hooks/            # Custom hooks (auth, profile, wishlist, feeds, kurs)
│   ├── pages/            # Home, Search, GameDetail, FreeGames, Wishlist, BudgetPlanner, About, Login, Register, Profile, NotFound
│   ├── services/         # Klien REST API bersama & adapter publik
│   └── utils/            # Format rupiah, tanggal, kalkulasi tabungan, filter
├── server/               # REST API NestJS + Prisma + Jest
│   ├── prisma/           # schema.prisma & migrasi SQL berurutan
│   └── src/              # Modul auth, health, profiles, wishlist, search-presets, budget-plans, giveaways, giveaway-bookmarks, contact-ticket, llm
└── public/docs/          # PRD & dokumentasi API (API-SPEC.md)
```

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 22 atau 24
- Database PostgreSQL (disarankan branch dev di Neon, atau PostgreSQL lokal)

### 1. Backend (`server/`)
```bash
cd server
npm ci
```
Salin `server/.env.example` menjadi `server/.env` dan isi nilainya (file `.env` diabaikan Git). Lalu jalankan migrasi, build, dan server:
```bash
npm run db:migrate
npm run build
npm start
```
API aktif di `http://localhost:3000/api/v1` dan Swagger di `http://localhost:3000/docs`.

### 2. Frontend (root repo)
```bash
npm ci
npm run dev
```
Buka `http://localhost:5173`. Proxy di `vite.config.js` otomatis meneruskan permintaan `/api/v1` ke `http://127.0.0.1:3000`.

### 3. Pengujian, Lint, dan Build
```bash
# Frontend (dari root)
npm run lint
npm run build

# Backend (dari server/)
cd server
npm run build
npm test
```

## Variabel Lingkungan

### Frontend (`.env.example`)
| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Opsional | Default `/api/v1`. Diisi URL API penuh (berakhiran `/api/v1`) bila frontend dan backend memakai domain terpisah tanpa rewrite proxy. |

### Backend (`server/.env.example`)
| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Connection string PostgreSQL (Neon di production). |
| `JWT_SECRET` | Ya | Secret acak minimal 32 byte untuk menandatangani JWT. |
| `JWT_TTL_SECONDS` | Tidak | Masa berlaku access token dalam detik (60–86400, default `900`). |
| `CORS_ORIGINS` | Production | Daftar origin frontend yang diizinkan, dipisah koma tanpa `/` di akhir (contoh: `https://gamer-wallet-tzy.vercel.app`). |
| `TRUST_PROXY_HOPS` | Tidak | Jumlah reverse proxy di depan aplikasi untuk pembacaan IP rate limit (default `1`). |
| `PORT` | Tidak | Port server lokal (default `3000`). |
| `GROQ_API_KEY` | Fitur AI | API key Groq. Jika kosong, fitur CRUD tetap berjalan normal dan endpoint AI membalas `503`. |
| `GROQ_MODEL` | Tidak | Model Groq yang mendukung Structured Outputs strict (default `openai/gpt-oss-20b`). |
| `LLM_REQUESTS_PER_HOUR` | Tidak | Batas permintaan AI per akun per jam (default `20`). |

## Konfigurasi Deployment & Prosedur Rilis

Rilis production berjalan menggunakan **Vercel** (frontend dan backend) serta **Neon PostgreSQL** (backend dipindahkan ke Vercel sebagai opsi cadangan karena layanan Free Render meminta kartu).

1. **Database (Neon):**
   - Pastikan seluruh migrasi di `server/prisma/migrations/` diterapkan berurutan sebelum atau saat rilis backend:
     ```bash
     cd server
     npm run db:migrate
     ```
2. **Backend (`server/`):**
   - Root directory: `server/`, build command: `npm run build`, start command: `npm start`.
   - Atur environment variable: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, `GROQ_API_KEY`, `GROQ_MODEL`, `LLM_REQUESTS_PER_HOUR`.
   - Endpoint health check: `GET /api/v1/health` (harus merespons `200 { "status": "ok" }`).
3. **Frontend (root):**
   - Build command: `npm run build`, output directory: `dist/`.
   - Terapkan rewrite SPA agar seluruh route frontend (`/login`, `/register`, `/profile`, `/wishlist`, `/budget`, `/search`, `/free-games`, `/game/:gameId`, `/about`) mengarah ke `index.html` dan tidak 404 saat halaman dimuat ulang.
   - Teruskan `/api/v1/*` ke backend production (atau set `VITE_API_BASE_URL` dan izinkan origin frontend di `CORS_ORIGINS`).
4. **Verifikasi Setelah Rilis:**
   - Cek `GET /api/v1/health` dan `GET /docs` (HTTP 200).
   - Uji dari domain production: Register/Login, refresh halaman `/profile` & `/wishlist` (SPA rewrite tidak 404), CRUD Profil/Wishlist/Preset/Budget/Bookmark/Tiket, pemisahan data antar 2 akun demo, serta fitur AI Groq.

## Pembagian Modul & Dokumentasi Lanjutan

| Anggota | Modul CRUD | Fitur AI (Groq) |
| --- | --- | --- |
| **Raken** | Auth, Guard, CORS, `PlayerProfile` (`/profiles`), UI Akun & Home, Dokumentasi Deploy | `POST /api/v1/profiles/ai/home-summary` |
| **Rifky** | `WishlistItem` (`/wishlist-items`), Detail Game | `POST /api/v1/wishlist-items/ai/priorities` |
| **Affan** | `SearchPreset` (`/search-presets`), Cari Game | `POST /api/v1/search-presets/ai/filters` |
| **Ibnu** | `BudgetPlan` (`/budget-plans`), Budget Planner | `POST /api/v1/budget-plans/ai/explain` |
| **Fattan** | `GiveawayBookmark` (`/giveaway-bookmarks`), Feed Game Gratis & `LlmService` | `POST /api/v1/giveaway-bookmarks/ai/picks` |
| **Rosa** | `ContactTicket` (`/contact-tickets`), Kontak/Tentang, QA & Laporan | `POST /api/v1/contact-tickets/ai/draft` |

Dokumentasi teknis lebih rinci tersedia di:
- [server/README.md](./server/README.md) — kontrak API backend, guard, error format, LLM, dan tes.
- [public/docs/API-SPEC.md](./public/docs/API-SPEC.md) — panduan demo integrasi dan pengukuran cache.
- [public/docs/PRD-Gamer-Wallet-TZY.md](./public/docs/PRD-Gamer-Wallet-TZY.md) — PRD dan status tim.
