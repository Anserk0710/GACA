<div align="center">

<img src="public/Logo/Logo.png" alt="GACA Logo" width="120" />

# GACA — General Affair Controlling Assets

**Portal internal modern untuk mengelola, melacak, dan mengaudit aset perusahaan.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Ant Design](https://img.shields.io/badge/Ant%20Design-6-1677FF?style=for-the-badge&logo=antdesign&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=for-the-badge&logo=prisma)
![MySQL](https://img.shields.io/badge/MySQL%20%2F%20MariaDB-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

[Fitur](#-fitur-utama) · [Tech Stack](#-tech-stack) · [Mulai Cepat](#-mulai-cepat) · [Arsitektur](#-arsitektur) · [Keamanan](#-keamanan)

</div>

---

## ✨ Tentang GACA

GACA membantu tim General Affair meninggalkan Excel manual. Setiap aset punya identitas unik, QR Code, riwayat perpindahan, dan jejak audit lengkap.

| 🎯 Tujuan | Manfaat |
|---|---|
| Identitas unik per aset | Kode aset otomatis + QR tak mudah ditebak |
| Pelacakan lengkap | Lokasi, PIC, kondisi, dan lifecycle aset |
| Verifikasi publik | Cek keaslian aset lewat QR tanpa membocorkan data internal |
| Akuntabel | Audit log untuk semua aktivitas penting |

## 🚀 Fitur Utama

<table>
<tr>
<td width="50%" valign="top">

### 📦 Manajemen Aset
- CRUD aset & kode aset otomatis
- Detail pembelian, foto, dan dokumen
- Tracking cabang, departemen, PIC, status, kondisi
- Riwayat perpindahan & soft delete

### 🔳 QR Code & Verifikasi
- Generate & cetak label QR
- Halaman verifikasi publik (`noindex`)
- Scanner QR internal yang terproteksi
- Kompatibel dengan QR lama

</td>
<td width="50%" valign="top">

### 🧯 Aset Khusus: APAR
- Data tabung, QR, dan penugasan PIC
- Inspeksi tabung, selang, tuas, breket + paraf
- Temuan otomatis & kartu tahunan
- Jadwal berikutnya satu bulan kalender (WITA)

### 📊 Dashboard & Laporan
- Ringkasan status, kondisi, cabang, kategori
- Laporan aset: Excel, PDF, cetak
- Impor Excel dengan pratinjau & validasi
- Audit log aktivitas

</td>
</tr>
</table>

## 🧰 Tech Stack

| Area | Teknologi |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| UI | Ant Design 6, Phosphor Icons, Recharts |
| Form & Validasi | React Hook Form, Zod |
| Database | MySQL / MariaDB via Prisma 7 (`@prisma/adapter-mariadb`) |
| Auth | Auth.js (NextAuth v5) Credentials, bcryptjs |
| QR | `react-qr-code`, `html5-qrcode` |
| Laporan | ExcelJS, pdfmake |
| Tanggal | Day.js |

## ⚡ Mulai Cepat

**Prasyarat:** Node.js 20+, npm, MySQL/MariaDB, Git.

```bash
# 1. Clone & install
git clone <repository-url>
cd GACA
npm install

# 2. Siapkan environment
cp .env.example .env      # lalu isi nilainya

# 3. Prisma
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed       # membuat akun Super Admin awal

# 4. Jalankan
npm run dev               # http://localhost:3000
```

### 🔐 Environment Variables

| Variable | Keterangan |
|---|---|
| `DATABASE_URL` | Koneksi MySQL/MariaDB, mis. `mysql://user:pass@localhost:3306/gaca` |
| `NEXTAUTH_SECRET` | Secret acak untuk sesi (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | URL aplikasi untuk Auth.js |
| `NEXT_PUBLIC_APP_URL` | URL publik, dipakai untuk link QR |
| `SEED_ADMIN_NAME` / `_EMAIL` / `_PASSWORD` | Akun admin awal (opsional) |

> [!WARNING]
> Jangan pernah meng-commit file `.env`. Gunakan `.env.example` sebagai template.

### 📜 Scripts

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Build & jalankan production |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` | Prettier |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Migrasi database |
| `npm run prisma:studio` | Prisma Studio |
| `npm run prisma:seed` | Seed data awal |
| `npx tsx --test tests/*.test.ts` | Jalankan uji otomatis |

> [!NOTE]
> Untuk database MySQL lama tanpa kolom inspeksi APAR, jalankan sekali:
> `npx prisma db execute --file prisma/mysql/20261221_apar.sql`, lalu `npm run prisma:generate` dan restart server. Riwayat di `prisma/migrations` berasal dari PostgreSQL.

## 🏗️ Arsitektur

```mermaid
flowchart TD
  A[UI - Ant Design] --> B[Next.js App Router]
  B --> C[Feature Components]
  C --> D[React Hook Form + Zod]
  D --> E[Server Actions / Route Handlers]
  E --> F[Permission Check]
  F --> G[Service Layer]
  G --> H[Prisma ORM]
  H --> I[(MySQL / MariaDB)]
```

**Aturan inti:**
- UI tidak query database langsung; semua mutation lewat server action/service.
- Semua input divalidasi Zod, dan semua action internal wajib cek session + permission.
- Perubahan penting masuk audit log; operasi multi-tabel memakai transaction.

### 📁 Struktur Folder

```txt
GACA/
├─ prisma/          # schema, seed, migrations, skrip SQL MySQL
├─ public/Logo/     # aset statis
├─ src/
│  ├─ app/          # route: (auth), (dashboard), (public), (print), api
│  ├─ components/   # komponen UI bersama
│  ├─ features/     # apar, assets, audit, auth, dashboard,
│  │                # master-data, qr, reports, users
│  ├─ lib/          # prisma, auth, permissions, utils
│  └─ types/
└─ tests/           # apar, datagrid, import, report
```

## 👥 Peran Pengguna

| Role | Tanggung Jawab |
|---|---|
| `SUPER_ADMIN` | Mengelola seluruh sistem, user, role, dan data |
| `ADMIN_GA` | Mengelola aset, master data, impor, dan laporan |
| `MANAGER` | Melihat dashboard, daftar aset, dan laporan |
| `PIC_ASSET` | Memantau dashboard & memeriksa APAR yang ditugaskan |
| `USER` | Melihat aset terkait dirinya |
| `VIEWER` | Hanya melihat data tertentu |

> Permission di UI hanya untuk pengalaman pengguna. Permission server adalah sumber kebenaran.

## 🧯 Panduan APAR

- Buka **Aset khusus → APAR** (`/apar`). Admin GA & Super Admin dapat menambah tabung (kategori `APR`, tipe `TABC`), membuat QR, inspeksi, dan menyelesaikan temuan. Manager: baca & ekspor.
- Untuk petugas lapangan, hubungkan akun `PIC_ASSET` dengan karyawan aktif di **Data master → Karyawan dan PIC**, lalu tetapkan sebagai PIC tabung. Kamera memerlukan HTTPS atau localhost.
- Pilihan **Tidak Baik** wajib diberi keterangan dan otomatis membuka temuan.

## 📥 Impor Excel

Memerlukan izin `assets_manage` dan `reports_view`.

1. **Import Data Asset → Download Template**, isi lembar **Aset** sesuai lembar **Contoh** (urutan kolom tetap, nomor seri sebagai teks, tanpa rumus).
2. Isi nama aset, cabang, kategori, tipe. Tanggal `YYYY-MM-DD`, harga tanpa pemisah ribuan, desimal dengan titik.
3. Unggah `.xlsx` maks **5 MB / 500 baris**, tinjau pratinjau, dan unduh laporan kesalahan bila ada.
4. Aset tanpa serial selalu dibuat baru; untuk serial yang sudah ada, centang baris untuk memperbarui.
5. Konfirmasi. Tiap baris disimpan dalam satu transaksi; perbaiki hanya baris yang gagal.

## 🔎 Verifikasi Publik

Route: `/public/assets/[token]` (tanpa login).

| ✅ Ditampilkan | ⛔ Disembunyikan |
|---|---|
| Kode, nama, kategori, tipe, cabang, departemen, status, kondisi | Serial, harga, supplier, invoice, foto, dokumen, PIC, riwayat, audit log |

## 🛡️ Keamanan

- Role-based access control & pengecekan permission di server.
- Token QR acak, route publik terbatas, halaman publik `noindex, nofollow`.
- Rate limit login, audit log aktif, error production tanpa stack trace.
- File sensitif lewat akses terkontrol; upload executable ditolak.
- HTTPS wajib di production; role default adalah `USER`.

## ✅ Checklist Pengujian

- **Fungsional:** login/logout, CRUD master data & aset, upload, QR generate/scan, verifikasi publik, inspeksi APAR, dashboard, ekspor/cetak sesuai filter, impor Excel, audit log.
- **Keamanan:** akses tanpa login ditolak, pembatasan per role, route internal terproteksi, file private tidak bisa diakses langsung, error login tidak membocorkan detail.

## 🚢 Deployment

1. Siapkan database production (MySQL/MariaDB) dan isi environment variable.
2. Jalankan migrasi Prisma dan seed secara aman.
3. `npm run build` lalu `npm start` (atau deploy ke Vercel/VPS).
4. Pastikan HTTPS, login, upload, PDF, dan scan QR berfungsi, serta backup aktif.

---

<div align="center">

**GACA** — Build asset control with clarity, security, and traceability.

<sub>Proyek internal perusahaan. Sesuaikan lisensi dengan kebijakan organisasi.</sub>

</div>
