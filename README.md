<div align="center">

<img src="./src/assets/images/hero_prau_sunrise_1798381429538.jpg" alt="Kanca Trip — Gunung Prau, Dieng, Wonosobo" width="100%" />

# Kanca Trip®

**Premium Mountain Experience, Captured by Kanca Visual.**  
Platform pemesanan **Open Trip**, **Private Trip**, **Guide Lokal**, dan **Dokumentasi Sinematik** untuk pendakian **Gunung Prau — Dieng, Wonosobo**.

[![Live Website](https://img.shields.io/badge/Live%20Website-kanca--trip.vercel.app-0369a1?style=for-the-badge&logo=vercel&logoColor=white)](https://kanca-trip.vercel.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0f172a)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=0f172a)](https://supabase.com/)

🌐 **[Buka Website Live → https://kanca-trip.vercel.app/](https://kanca-trip.vercel.app/)**

</div>

---

## Tentang Kanca Trip

**Kanca Trip** adalah platform web modern untuk layanan pendakian Gunung Prau (2.590 mdpl) di kawasan Dieng, Wonosobo, Jawa Tengah. Dirancang untuk memudahkan calon pendaki memilih paket, melihat ketersediaan kuota keberangkatan secara *real-time*, melakukan pemesanan terstruktur, memantau status booking, hingga mengelola operasional dari satu Admin Console berbasis Supabase.

---

## Fitur Utama

- **Katalog Paket & Detail Interaktif**  
  Menampilkan layanan *Private Trip Eksklusif Prau*, *Open Trip Sunrise Prau*, *Paket Guide Lokal Bersertifikat*, serta *Add-on Dokumentasi Sinematik Kanca Visual* lengkap dengan harga, fasilitas, highlight, dan itinerary.
- **Booking Wizard Terintegrasi & Atomic RPC**  
  Alur pemesanan bertahap dengan validasi jadwal/kuota *real-time*, pilihan basecamp (Patak Banteng, Dieng, Dwarawati, Kalilembu), add-on layanan, idempotency key, dan penyimpanan transaksional melalui PostgreSQL RPC (`create_booking_atomic`).
- **Cek Status Booking (`/cek-booking`)**  
  Pelanggan dapat mengecek status pesanan secara aman menggunakan kombinasi **Kode Booking** (`KCT-YYYY-XXXXXX`) dan **Nomor WhatsApp** via RPC (`lookup_booking_status`).
- **Informasi Pendakian & Kebijakan (`/informasi`, `/kebijakan`)**  
  Panduan jalur, perlengkapan, profil guide terverifikasi, galeri dokumentasi, serta Syarat & Ketentuan dan kebijakan pembatalan.
- **Admin Console (`/admin`)**  
  Dashboard operasional terproteksi **Supabase Auth + Row Level Security (RBAC)** untuk mengelola pesanan, paket layanan, jadwal keberangkatan & kuota, guide, testimoni, galeri, serta kebijakan situs.

---

## Halaman & Rute

| Rute | Deskripsi |
| --- | --- |
| `/` | Landing page, katalog paket, showcase dokumentasi Kanca Visual, profil Gunung Prau, testimoni & alur booking |
| `/booking` | Formulir pemesanan (Booking Wizard) dengan jadwal & kuota real-time |
| `/cek-booking` | Halaman pengecekan status pesanan & bukti booking |
| `/informasi` | Panduan persiapan pendakian & informasi jalur Gunung Prau |
| `/kebijakan` | Syarat & Ketentuan, kebijakan DP, reschedule, dan pembatalan |
| `/admin` | Admin Console (login Supabase Auth dengan role `admin`) |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Framer Motion, Lucide React
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row Level Security, Atomic SQL RPCs)
- **Deployment:** Vercel (SPA Routing via `vercel.json`)

---

## Struktur Proyek

```text
kancatrip/
├── public/                 # Aset publik, robots.txt, sitemap.xml
├── src/
│   ├── assets/images/      # Aset visual paket & dokumentasi Gunung Prau
│   ├── components/         # Komponen UI (Hero, PackageCatalog, BookingWizard, AdminDashboard, dll.)
│   ├── data/               # Fallback data pratinjau katalog & kebijakan
│   ├── lib/                # Konfigurasi & normalisasi klien Supabase
│   ├── services/           # Layer layanan publik & admin (bookingService, adminService)
│   ├── types/              # Definisi tipe TypeScript & skema database
│   └── utils/              # Formatter & SEO metadata per rute
├── supabase/
│   ├── schema.sql          # Skema PostgreSQL lengkap, RLS policies, & RPC functions
│   └── migrations/         # Catatan migrasi produksi
├── vercel.json             # Konfigurasi SPA rewrite untuk Vercel
└── vite.config.ts          # Konfigurasi Vite & fallback env var Vercel–Supabase
```

---

## Menjalankan Secara Lokal

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/estuputera/KancaTrip.git
cd KancaTrip
npm install
```

### 2. Konfigurasi Environment Variables

Salin `.env.example` menjadi `.env.local` lalu isi kredensial Supabase:

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT_ID.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"

# Opsional — kontak resmi (format internasional tanpa '+' atau spasi)
VITE_ADMIN_WHATSAPP="628xxxxxxxxxx"
VITE_INSTAGRAM_URL="https://instagram.com/username"
```

### 3. Setup Database Supabase

1. Buka **Supabase Dashboard → SQL Editor**.
2. Jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql).
3. Untuk akses `/admin`, buat akun di **Authentication → Users**, lalu jalankan:
   ```sql
   update public.profiles set role = 'admin' where email = 'EMAIL_ADMIN_ANDA';
   ```

### 4. Jalankan Development Server

```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:3000`.

### Build Produksi & Typecheck

```bash
npm run lint
npm run build
```

---

<div align="center">

Dikembangkan untuk **Kanca Trip®** · Live di **[kanca-trip.vercel.app](https://kanca-trip.vercel.app/)**

</div>
