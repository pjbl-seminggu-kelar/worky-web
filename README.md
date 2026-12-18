# Worky Web

Worky adalah aplikasi web pendamping latihan di rumah (*AI Workout Form Coach*) yang memproses kamera langsung di browser untuk menghitung repetisi yang valid, menilai kedalaman gerakan, dan mencatat progres latihan pengguna.

## Fitur Utama

- **Autentikasi & Sinkronisasi Akun** (`/login`, `/register`): Login dan registrasi dengan validasi password minimal 6 karakter, lalu sinkronisasi otomatis status plan aktif dan onboarding dari API backend.
- **Onboarding & Generator Plan** (`/onboarding`): Kuesioner 6 langkah (umur, berat badan, tujuan, level pengalaman, peralatan, frekuensi, dan durasi sesi) yang otomatis ter-prefill dari profil user (`GET /users/me`) dan menghasilkan workout plan mingguan (`POST /plans/generate`).
- **Beranda & Streak Mingguan** (`/home`): Ringkasan streak dan target sesi mingguan, carousel daftar gerakan dari API lengkap dengan badge status AI (`AI Aktif`, `Beta`, `Segera`), serta riwayat sesi latihan.
- **Jadwal Latihan & Rest Day** (`/plan`): Menampilkan fokus latihan hari ini, daftar jadwal mingguan, tombol mulai sesi, dan klaim *rest day* yang tersinkron dengan status streak harian.
- **Katalog & Detail Gerakan** (`/exercies`, `/exercies/$id`): Pencarian dan filter kategori gerakan (`Semua`, `Upper`, `Lower`, `Core`), panduan posisi kamera, poin pengecekan AI, skor form terakhir, serta pengatur target Set, Repetisi/Durasi, dan Istirahat.
- **Sesi Live Camera CV** (`/sesi`): Deteksi pose di browser dengan MediaPipe PoseLandmarker Full + model ONNX ANN (`ann_depth_v1.onnx`) untuk klasifikasi kedalaman push-up secara realtime, pengiriman event repetisi ke `POST /sessions/:id/events`, penanganan keluar sesi (`POST /sessions/:id/abandon`), dan dukungan mode latihan tunggal lewat query params.
- **Laporan Sesi & Profil** (`/hasil`, `/profil`): Ringkasan skor kedalaman valid, timeline repetisi perlu koreksi baik dari database (`?sessionId=...`) maupun fallback `sessionStorage`, serta grafik kualitas form 7 hari terakhir di halaman profil.

## Tech Stack

- **Framework & Routing**: React 19, TanStack Start, TanStack Router, TanStack Query
- **Build & Styling**: Vite 8, Nitro, Tailwind CSS 4
- **Computer Vision (In-Browser)**: `@mediapipe/tasks-vision`, `onnxruntime-web`
- **Testing & Quality**: Vitest, Testing Library, TypeScript, ESLint

## Struktur Proyek

```text
worky-web/
├── public/vision/models/        # Model ONNX, contract, dan pose model
├── scripts/prepare-vision.mjs   # Salin runtime WASM MediaPipe & ONNX saat postinstall
├── src/
│   ├── components/              # Komponen UI (AuthLayout, BottomNav, ui/*)
│   ├── hooks/                   # Custom hooks termasuk use-pushup-camera.ts
│   ├── lib/
│   │   ├── api.ts               # Fetch client & resolver URL proxy /api/worky
│   │   ├── auth.ts              # Helper auth, mapping onboarding, dan profil
│   │   ├── exercises.ts         # Filter/cari katalog, badge cvStatus, skor terakhir
│   │   ├── workouts.ts          # Tipe plan/sesi, pembangun jadwal, mapper laporan
│   │   └── pushup/              # Pose geometry, FSM v2, model ANN, reducer sesi
│   ├── routes/                  # Halaman & route proxy API (/api/worky/*)
│   └── test/                    # Unit test Vitest
├── .env.example                 # Contoh konfigurasi environment
└── PUSHUP-INTEGRATION.md        # Dokumentasi teknis integrasi kamera push-up
```

## Prasyarat & Instalasi

- Node.js (disarankan LTS terbaru) dan npm
- Backend `worky-backend` berjalan lokal atau menggunakan upstream default

1. Install dependensi:

```bash
npm install
```

Perintah ini otomatis menjalankan `node scripts/prepare-vision.mjs` untuk menyiapkan file runtime WASM MediaPipe dan ONNX di folder `public/vision/`.

2. Salin konfigurasi environment dari `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi variabel di `.env` sesuai kebutuhan:

- `WORKY_API_URL` - URL upstream backend untuk proxy server `/api/worky/*` dan SSR (contoh lokal: `http://localhost:5000/api/v1`; default jika kosong: `https://api-worky.vercel.app/api/v1`).
- `VITE_API_BASE_URL` - Base URL API di sisi client (opsional; nilai `localhost:5000` atau `api-worky` otomatis diarahkan lewat proxy `/api/worky`).

## Menjalankan Aplikasi & Verifikasi

- **Development server**:

```bash
npm run dev
```

- **Unit test (Vitest)**:

```bash
npm test
```

- **Cek parity model ONNX**:

```bash
npm run test:models
```

- **Typecheck & Production build**:

```bash
npx tsc --noEmit
npm run build
```

- **Preview hasil build**:

```bash
npm run preview
```

Untuk detail teknis pipeline kamera, kalibrasi tangan, FSM v2, dan checklist pengujian kamera fisik, lihat [PUSHUP-INTEGRATION.md](./PUSHUP-INTEGRATION.md).
