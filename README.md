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
- Satu kode dan QR mencakup satu atau beberapa unit dengan lokasi, PIC, kondisi, dan status yang sama. Aset lama berjumlah 1 unit.
- Harga perolehan di formulir dan impor Excel adalah harga per unit. Total pembelian sama dengan jumlah unit dikali harga per unit.
- Penyusutan opsional menggunakan persentase tetap dari total pembelian setiap ulang tahun pembelian (WITA). Untuk 29 Februari, gunakan 28 Februari pada tahun biasa. Nilai buku minimal nol. Perubahan harga, jumlah, tanggal atau persentase menghitung ulang seluruh jadwal.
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

**Prasyarat:** Node.js 20+, npm, MySQL 8+ atau MariaDB dengan fungsi jendela `DENSE_RANK`, Git. Pencocokan nomor seri Unicode mengikuti `utf8mb4_unicode_ci` pada skema proyek.

```bash
# 1. Clone & install
git clone <repository-url>
cd GACA
npm install

# 2. Siapkan environment
cp .env.example .env      # isi DATABASE_URL, auth, URL dan kredensial admin awal

# 3. Prisma
npm run prisma:generate
npx prisma migrate deploy  # MySQL kosong. Untuk database lama ikuti panduan di bawah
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
| `TRUST_LOGIN_PROXY` | Bawaan `false`. Aktifkan hanya jika proksi menimpa `X-Real-IP` dan akses langsung ke aplikasi ditutup. |
| `NEXT_PUBLIC_APP_URL` | Alamat publik label QR, misalnya `https://aset.example.org` |
| `SEED_ADMIN_NAME` / `_EMAIL` / `_PASSWORD` | Email wajib. Sandi wajib untuk akun baru, minimal 8 karakter dan maksimal 72 byte. Nama opsional. |

> [!WARNING]
> Jangan pernah meng-commit file `.env`. Gunakan `.env.example` sebagai template.

### Alamat label QR

Isi `NEXT_PUBLIC_APP_URL` dengan alamat HTTP atau HTTPS yang dapat dijangkau ponsel pengguna. Gunakan nama host dan port bila perlu, tanpa kredensial, jalur, kueri atau fragmen. Di produksi, pembuatan QR berhenti jika konfigurasi kosong, tidak valid atau menunjuk localhost. `NEXTAUTH_URL` tetap untuk autentikasi.

Sebelum mengganti domain, hitung label per alamat tanpa menampilkan token. Cocokkan hasil dengan label fisik yang masih terpasang.

```sql
SELECT CASE WHEN qrValue LIKE 'http%://%/%'
            THEN SUBSTRING_INDEX(qrValue, '/', 3)
            ELSE 'Format lain' END AS alamat, COUNT(*) AS jumlah
FROM AssetQrCode GROUP BY alamat;
```

Cetak ulang memakai alamat baru dengan jalur dan token lama untuk `/public/assets/…` dan `/qr/scan/…`. URL tersimpan tidak diubah. Untuk label fisik yang masih dipakai, pertahankan pengalihan dari host lama dengan jalur yang sama atau ganti label tersebut. Periksa format lain secara terpisah. Hindari fitur buat ulang QR saat pindah domain karena fitur itu mengganti token.

### 📜 Scripts

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Build & jalankan production |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` | Prettier |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Membuat migrasi MySQL saat pengembangan |
| `npm run prisma:studio` | Prisma Studio |
| `npm run prisma:seed` | Seed data awal |
| `npx tsx --test tests/*.test.ts` | Jalankan uji otomatis |

### Migrasi MySQL dan akun awal

Prisma membaca `prisma/mysql/migrations`. Folder `prisma/migrations` menyimpan arsip PostgreSQL. Gunakan `npx prisma migrate deploy` untuk penerapan. Gunakan `npm run prisma:migrate` hanya pada database pengembangan.

Untuk **MySQL yang sudah berisi data tanpa riwayat Prisma**, cadangkan database dan uji pemulihannya pada salinan. Pastikan `DATABASE_URL` menunjuk ke salinan yang tepat sebelum menjalankan langkah berikut.

1. Jalankan `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code`. Tambahkan `--script` untuk meninjau SQL. Untuk skema awal `0_init`, selisih yang diharapkan adalah `Asset.quantity`, `AssetPurchase.depreciationRate` dan tabel `LoginLimit` sesuai dua migrasi setelah baseline. Tinjau selisih lain sebelum melanjutkan. Skrip `prisma/mysql/20261221_apar.sql` hanya sesuai untuk instalasi yang belum memiliki keenam kolom tersebut. Jangan jalankan skrip itu pada tabel yang sudah lengkap.
2. Setelah memastikan struktur sesuai dengan migrasi awal, jalankan `npx prisma migrate resolve --applied 0_init` sekali agar Prisma mengenali struktur yang sudah ada. Jika ada riwayat migrasi lain, cocokkan riwayat tersebut dahulu.
3. Jika kedua kolom baru sudah ada dan cocok dengan migrasi tersebut, tandai juga `npx prisma migrate resolve --applied 20261222_asset_quantity_depreciation`. Jika kedua kolom belum ada, biarkan migrasi tersebut tertunda. Jalankan `npx prisma migrate deploy`, lalu `npm run prisma:generate`. Verifikasi data dan inspeksi sebelum mengulangi prosedur pada instalasi sebenarnya. Jangan melakukan reset database berisi data.

Seed hanya membuat admin jika email belum terdaftar. Akun yang sudah ada harus berupa Super Admin aktif. Seed ulang mempertahankan sandi dan status. Hapus sandi seed dari lingkungan setelah inisialisasi. Jika pernah memakai sandi contoh, ganti sandi akun melalui pengelolaan pengguna.

### Penyimpanan lampiran privat

Batas foto 5 MiB dan dokumen 10 MiB per berkas. Konfigurasi `bodySizeLimit: "12mb"` berlaku untuk semua Server Actions dan memberi ruang bagi data formulir. Pastikan platform dan proksi menerima permintaan hingga 12 MiB.

Pasang volume persisten pada `storage/` di direktori kerja aplikasi. Semua proses harus memakai volume yang sama. Batasi akses ke pengguna sistem yang menjalankan GACA dan jangan sajikan direktori ini lewat server statis. File diperiksa berdasarkan jenis dan penanda format, tanpa pemindaian malware.

Untuk instalasi lama, hentikan unggahan dan tutup akses statis ke `/uploads/assets/` di proksi. Cadangkan lampiran di luar direktori publik. Build dan startup akan berhenti bila folder lama masih ada. Contoh berikut untuk Linux dengan tujuan kosong, dijalankan dari akar proyek dalam masa pemeliharaan.

```bash
set -eu
test -d public/uploads/assets
test ! -e storage/uploads/assets
test ! -e storage/assets-sebelum-migrasi
mkdir -p storage/uploads
cp -a public/uploads/assets storage/uploads/assets
diff -qr public/uploads/assets storage/uploads/assets
mv public/uploads/assets storage/assets-sebelum-migrasi
```

Jika ada tautan simbolis atau folder tujuan sudah terisi, periksa manual sebelum menyalin. Pertahankan struktur direktori dan nilai `storagePath`. Kosongkan cache URL lama pada proksi. Setelah restart, cek akses foto dan dokumen dari akun berizin, penolakan akses anonim, dan pastikan URL statis lama tidak lagi mengirim isi file. Simpan cadangan hingga verifikasi selesai.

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
- Isi kondisi keempat komponen. Minimal satu komponen harus dinilai **Baik** atau **Tidak Baik** sebelum paraf.
- Pilihan **Tidak Baik** wajib diberi keterangan dan otomatis membuka temuan.

## 📥 Impor dan update massal aset

Di **Daftar aset** atau **Laporan aset**, buka **Impor aset**. Unduh templat kosong atau templat sesuai filter. Untuk beberapa aset saja, centang baris di Daftar aset lalu pilih **Templat terpilih**. Gunakan lembar **Aset** dengan urutan kolom tetap, maksimal 1.000 baris dan 5 MB. Simpan nomor seri sebagai teks, tanggal dalam format `YYYY-MM-DD`, dan harga per unit tanpa pemisah ribuan. Gunakan titik desimal dan tempel rumus sebagai nilai.

| Mode | Kode aset kosong | Kode terdaftar | Kode tidak dikenal |
|---|---|---|---|
| Import aset baru | Buat | Tolak | Tolak |
| Update saja | Tolak | Perbarui | Tolak |
| Import & update otomatis | Buat | Perbarui | Tolak |

- Aset baru memerlukan nama aset, kode cabang, kode kategori, dan kode tipe. Kode tipe harus sesuai dengan kategori dan kode departemen harus sesuai dengan cabang. Nama keempatnya diambil dari data master. Templat lama yang menyertakan nama tetap dapat diimpor. Sistem membuat kode otomatis. Nomor seri harus unik bila diisi. Kolom kosong saat update mempertahankan data lama.
- Untuk mengedit tanpa Excel, centang aset lalu pilih **Update massal**. Pilih kolom, ubah sel individual atau gunakan **Semua** untuk menetapkan satu nilai pada seluruh pilihan.
- Periksa perubahan dan centang baris yang ingin disimpan. Gunakan **Cocokkan master** untuk memilih data aktif atau konfirmasikan pembuatan master baru. Perpindahan cabang memerlukan konfirmasi pelepasan penempatan lama. Isi alasan untuk perubahan finansial dan perpindahan cabang.
- Baris yang gagal validasi masuk laporan kesalahan. Aplikasi memeriksa ulang versi aset lalu menyimpan baris valid, riwayat, mutasi dan audit dalam satu transaksi. Jika koneksi terputus, periksa **Riwayat batch** sebelum mengulangi impor.
- Di **Riwayat batch → Detail**, admin dapat melakukan rollback satu kali dalam 30 hari dengan alasan wajib. Aset lama dikembalikan, aset baru diarsipkan, dan konflik dilewati. Master baru dan riwayat tetap tersimpan.

Hak akses terpisah di `src/features/auth/permissions.ts` diberikan kepada `ADMIN_GA` dan `SUPER_ADMIN`. Riwayat memakai tabel `ImportBatch` dan `ImportBatchRow` yang sudah ada. Batch rollback menyimpan ID batch sumber pada `fileName`.

Untuk tes integrasi, siapkan database lokal khusus bernama `gaca_batch_test` di `127.0.0.1` dan terapkan migrasi proyek ke database tersebut. Jalankan `BATCH_TEST_URL=mysql://...@127.0.0.1:3306/gaca_batch_test node --import tsx --test tests/*.test.ts`. Tes ini menambahkan data uji dan dilewati bila variabel tidak diisi.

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

### Batas login

Terapkan [migrasi LoginLimit](prisma/mysql/migrations/20261222_login_limit/migration.sql) dengan `npx prisma migrate deploy` sebelum versi ini menerima trafik. Jalankan `npm run prisma:generate` sebelum build. Tanpa tabel baru, permintaan login akan gagal.

Semua proses menggunakan waktu dan penghitung database yang sama. Batas per menit adalah 5 pemeriksaan sandi per akun aktif dan 60 permintaan berformat valid per sumber. Login berhasil ikut dihitung. Jendela satu menit dimulai pada percobaan pertama. Permintaan yang ditolak tidak memperpanjang masa tunggu. Aplikasi menampilkan pesan umum.

Secara bawaan, semua pengguna berbagi batas sumber. Aktifkan `TRUST_LOGIN_PROXY=true` hanya bila satu-satunya jalur masuk melalui proksi tepercaya yang selalu mengganti `X-Real-IP` dengan IP klien. Header kosong atau tidak valid memakai batas bersama. Periksa konfigurasi ini jika banyak staf memakai jaringan yang sama.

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
