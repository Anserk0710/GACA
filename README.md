<div align="center">

# GACA — General Affair Controlling Assets

### Modern internal asset control portal for General Affair operations

GACA adalah web application internal untuk membantu tim General Affair mengelola, melacak, memindahkan, memverifikasi, mendokumentasikan, dan mengaudit asset perusahaan secara digital.

<br />

![Project Status](https://img.shields.io/badge/status-development--ready-0F3D5E?style=for-the-badge)
![Version](https://img.shields.io/badge/version-4.1-00A6A6?style=for-the-badge)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20MUI%20%2B%20Prisma-1F2937?style=for-the-badge)
![Database](https://img.shields.io/badge/database-PostgreSQL-0288D1?style=for-the-badge)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Core Modules](#core-modules)
- [Public Verification](#public-verification)
- [User Roles](#user-roles)
- [Database Standard](#database-standard)
- [Folder Structure](#folder-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Development Roadmap](#development-roadmap)
- [Security Baseline](#security-baseline)
- [Testing Checklist](#testing-checklist)
- [Deployment Notes](#deployment-notes)

---

## Overview

**GACA** adalah singkatan dari **General Affair Controlling Assets**.

Project ini dirancang sebagai portal internal untuk digitalisasi proses kontrol asset perusahaan, mulai dari pendataan asset, QR code, transfer asset, berita acara digital, laporan asset rusak/hilang, sampai dashboard dan report.

Tujuan utama GACA:

- Mengurangi ketergantungan pada Excel manual.
- Memberikan identitas unik untuk setiap asset.
- Melacak posisi, PIC, kondisi, dan lifecycle asset.
- Mengelola transfer asset dengan approval digital.
- Membuat dokumen serah-terima dan berita acara secara lebih aman.
- Menyediakan QR verification untuk asset dan dokumen public terbatas.
- Menjaga audit trail untuk aktivitas penting di sistem.

---

## Key Features

### Asset Management

- CRUD asset.
- Generate kode asset otomatis.
- Detail pembelian asset.
- Upload foto dan dokumen asset.
- Tracking lokasi, department, cabang, PIC, status, dan kondisi.
- Movement history.
- Soft delete untuk data penting.

### QR Code & Verification

- Generate QR Code asset.
- Print label QR asset.
- Public asset verification page.
- Compatibility route untuk QR lama.
- Scanner QR internal yang tetap protected.
- Token QR random dan tidak mudah ditebak.

### Transfer Asset Digital

- Request transfer asset.
- Review dan approval GA.
- Release asset oleh PIC lama.
- Receive asset oleh PIC baru.
- Signature canvas.
- Timeline transfer.
- Generate PDF serah-terima.
- Public BA verification berbasis QR.

### Incident Management

- Laporan asset rusak.
- Laporan asset hilang.
- Review GA.
- BA Kerusakan.
- BA Kehilangan.
- Signature digital.
- Update status asset sesuai keputusan GA.

### Specialized Asset

- Detail khusus APAR.
- Inspection history APAR.
- Reminder due date APAR.
- Detail khusus kendaraan.
- Service history kendaraan.
- Reminder pajak dan STNK.

### Dashboard & Reporting

- Dashboard summary.
- Chart asset per kategori, cabang, status, dan kondisi.
- Report asset.
- Report transfer.
- Report incident.
- Export Excel.
- Export PDF.
- Import data asset awal dari Excel.

### Security & Audit

- Role-based access control.
- Server-side permission check.
- Audit log untuk aktivitas penting.
- Public route terbatas.
- File sensitif menggunakan akses terkontrol.
- Public verification page dengan `noindex, nofollow`.

---

## Tech Stack

| Area | Technology |
|---|---|
| Framework | Next.js App Router |
| Language | TypeScript |
| UI Library | MUI Core |
| Data Table | MUI X Data Grid Community |
| Charts | MUI X Charts |
| Date Input | MUI X Date Pickers |
| Admin Shell | Toolpad Core / Custom MUI Dashboard Layout |
| Form | React Hook Form |
| Validation | Zod |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | Auth.js / NextAuth Credentials |
| Password Hashing | bcrypt / argon2 |
| File Storage | Supabase Storage / Cloudinary |
| QR Code | qrcode / react-qr-code |
| Signature | react-signature-canvas |
| PDF | React PDF / PDFKit |
| Excel | ExcelJS |
| Deployment | Vercel + Supabase / Neon PostgreSQL |

---

## System Architecture

```mermaid
flowchart TD
  A[User Interface - MUI] --> B[Next.js App Router]
  B --> C[Feature Components]
  C --> D[React Hook Form + Zod]
  D --> E[Server Actions / Route Handlers]
  E --> F[Permission Check]
  F --> G[Service Layer]
  G --> H[Repository Layer]
  H --> I[Prisma ORM]
  I --> J[(PostgreSQL)]
```

Core rules:

- UI tidak query database langsung.
- Semua mutation lewat server action/service.
- Semua input divalidasi dengan Zod.
- Semua action internal wajib cek session dan permission.
- Semua perubahan penting masuk audit log.
- Operasi multi-table wajib menggunakan transaction.

---

## Core Modules

| Module | Description |
|---|---|
| Dashboard | Ringkasan asset, chart, reminder, dan quick insight |
| Master Data | Cabang, department, karyawan, lokasi, kategori, type asset |
| User Management | User, role, status, dan akses dasar |
| Asset | CRUD asset, purchase detail, photo, document, status, condition |
| QR | Generate, regenerate, print label, scan, public verification |
| Transfer | Request, approval, release, receive, completed, PDF |
| Public Document | Verifikasi public dokumen transfer dengan token |
| Incident | Laporan rusak/hilang, review, BA, signature, PDF |
| APAR | Detail APAR dan inspection history |
| Vehicle | Detail kendaraan dan service history |
| Report | Report asset, transfer, incident, export Excel/PDF |
| Import | Import data awal asset dari Excel |
| Audit Log | Catatan aktivitas penting sistem |
| Settings | Konfigurasi dasar aplikasi |

---

## Public Verification

GACA memiliki dua jenis public verification yang bisa dibuka tanpa login, tetapi tetap dibatasi agar tidak membocorkan data internal.

### Public Asset Verification

Route:

```txt
/public/assets/[token]
```

Data yang boleh tampil:

- Asset code.
- Nama asset.
- Kategori.
- Type.
- Cabang.
- Department.
- Status.
- Kondisi.

Data yang tidak boleh tampil:

- Serial number.
- Harga pembelian.
- Supplier.
- Invoice.
- Foto asset.
- Dokumen asset.
- PIC.
- Movement history.
- Audit log.

### Public Transfer Document Verification

Route:

```txt
/documents/transfers/[token]
```

Aturan:

- Hanya tampil jika transfer berstatus `COMPLETED`.
- Tidak menampilkan tanda tangan asli.
- Memakai watermark `SUCCESS`.
- Tidak menyediakan tombol print.
- Token dapat di-revoke oleh role administratif.
- Page wajib menggunakan `noindex, nofollow`.

---

## User Roles

| Role | Main Responsibility |
|---|---|
| `SUPER_ADMIN` | Mengelola seluruh sistem, user, role, master data, dan semua data |
| `ADMIN_GA` | Mengelola asset, transfer, incident, APAR, kendaraan, dan report GA |
| `MANAGER` | Melihat dashboard/report dan melakukan approval jika dibutuhkan |
| `PIC_ASSET` | Bertanggung jawab atas asset, release/receive, dan report incident |
| `USER` | Melihat asset terkait dirinya dan membuat laporan sesuai akses |
| `VIEWER` | Melihat data tertentu tanpa aksi perubahan |

> Permission UI hanya untuk pengalaman pengguna. Permission server tetap menjadi sumber kebenaran.

---

## Database Standard

Semua table utama menggunakan ID unik non-berurutan.

```prisma
id String @id @default(cuid())
```

Rules:

- Jangan memakai `Int autoincrement` sebagai primary key.
- Foreign key menggunakan `String`.
- Setiap table utama memiliki `createdAt` dan `updatedAt`.
- Gunakan `deletedAt` untuk soft delete jika data tidak boleh hilang permanen.
- Kode bisnis tetap unik, tetapi bukan primary key utama.

Contoh kode bisnis:

| Type | Format | Example |
|---|---|---|
| Asset Code | `{BRANCH_CODE}-{CATEGORY_CODE}-{TYPE_CODE}-{YEAR}-{RUNNING_NUMBER}` | `DPS-ELK-MNTR-2026-0001` |
| Transfer Number | `TRF-{YEAR}-{RUNNING_NUMBER}` | `TRF-2026-000001` |
| BA Kerusakan | `BA-RSK-{YEAR}-{RUNNING_NUMBER}` | `BA-RSK-2026-000001` |
| BA Kehilangan | `BA-HLG-{YEAR}-{RUNNING_NUMBER}` | `BA-HLG-2026-000001` |
| Import Batch | `IMP-{YEAR}{MONTH}{DAY}-{RUNNING_NUMBER}` | `IMP-20260512-0001` |

### MUI DataGrid Row ID

```tsx
<DataGrid
  rows={rows}
  columns={columns}
  getRowId={(row) => row.id}
/>
```

Rules:

- Jangan memakai index array sebagai row ID.
- Jangan memakai asset code sebagai primary row ID.
- Action edit/detail/delete harus memakai internal `id`.
- Kode asset tetap ditampilkan sebagai kolom terpisah.

---

## Folder Structure

```txt
gaca/
  prisma/
    schema.prisma
    seed.ts
    migrations/

  public/
    logo/
    qr-label-template/

  src/
    app/
      (auth)/
        login/

      (public)/
        public/
          assets/
            [token]/
        documents/
          transfers/
            [token]/

      (dashboard)/
        dashboard/
        master-data/
        users/
        assets/
        qr/
        transfers/
        incidents/
        apar/
        vehicles/
        reports/
        audit-logs/
        settings/
        unauthorized/

      api/
        auth/
        files/

    components/
      layout/
      shared/
      forms/
      data-grid/
      upload/
      qr/
      signature/
      pdf/

    features/
      auth/
      master-data/
      assets/
      transfers/
      incidents/
      apar/
      vehicles/
      reports/
      audit-logs/

    lib/
      auth/
      prisma/
      permissions/
      validations/
      storage/
      utils/

    server/
      actions/
      services/
      repositories/
```

---

## Getting Started

### Prerequisites

Pastikan sudah terinstall:

- Node.js 20+
- pnpm / npm / yarn
- PostgreSQL
- Git

Rekomendasi package manager:

```bash
pnpm
```

### 1. Clone Repository

```bash
git clone <repository-url>
cd gaca
```

### 2. Install Dependencies

```bash
pnpm install
```

Atau jika menggunakan npm:

```bash
npm install
```

### 3. Setup Environment

Copy file environment:

```bash
cp .env.example .env
```

Lalu sesuaikan value database, auth secret, app URL, dan storage.

### 4. Generate Prisma Client

```bash
pnpm prisma generate
```

### 5. Run Database Migration

```bash
pnpm prisma migrate dev
```

### 6. Seed Initial Data

```bash
pnpm prisma db seed
```

Seed minimal berisi user `SUPER_ADMIN` untuk akses awal.

### 7. Run Development Server

```bash
pnpm dev
```

Buka aplikasi di:

```txt
http://localhost:3000
```

---

## Environment Variables

File `.env.example` minimal:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"

NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="change-this-secret"

APP_URL="http://localhost:3000"
APP_ENV="development"

STORAGE_PROVIDER="supabase"
SUPABASE_URL=""
SUPABASE_SERVICE_ROLE_KEY=""
SUPABASE_STORAGE_BUCKET="gaca-files"

MAX_UPLOAD_SIZE_MB="10"
RATE_LIMIT_LOGIN_PER_MINUTE="5"
```

Production notes:

- Jangan commit file `.env`.
- Gunakan `NEXTAUTH_SECRET` yang kuat.
- Pastikan `NEXTAUTH_URL` dan `APP_URL` sesuai domain production.
- Storage bucket untuk dokumen/foto sensitif harus private.

---

## Available Scripts

Contoh scripts yang direkomendasikan:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:studio": "prisma studio",
    "db:seed": "prisma db seed"
  }
}
```

---

## Development Roadmap

```mermaid
flowchart LR
  P0[Phase 0<br/>Documentation]
  P1[Phase 1<br/>Planning & Prisma]
  P2[Phase 2<br/>Setup & Auth]
  P3[Phase 3<br/>Master Data]
  P4[Phase 4<br/>Asset Core]
  P5[Phase 5<br/>QR Asset]
  P6[Phase 6<br/>Transfer]
  P65[Phase 6.5<br/>Public Verification]
  P7[Phase 7<br/>Incident & BA]
  P8[Phase 8<br/>APAR]
  P9[Phase 9<br/>Vehicle]
  P10[Phase 10<br/>Dashboard & Report]
  P11[Phase 11<br/>Security]
  P12[Phase 12<br/>Deployment]

  P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P65 --> P7 --> P8 --> P9 --> P10 --> P11 --> P12
```

### Priority Order

| Priority | Phase | Focus |
|---|---|---|
| 1 | Phase 0–4 | Foundation, auth, role, database, master data, asset core |
| 2 | Phase 5–7 | QR, transfer digital, public verification, incident, BA |
| 3 | Phase 8–9 | APAR dan kendaraan |
| 4 | Phase 10 | Dashboard, report, export, import |
| 5 | Phase 11–12 | Security hardening, testing, deployment, go-live |

---

## Security Baseline

Checklist utama sebelum production:

- Password di-hash menggunakan bcrypt atau argon2.
- Password minimal 8 karakter.
- Session memiliki expiry.
- Semua dashboard route protected.
- Semua server action cek session.
- Semua server action cek permission.
- File private tidak memakai public URL permanen.
- Gunakan signed URL untuk dokumen/foto sensitif.
- Batasi ukuran dan mime type file upload.
- Public asset verification hanya menampilkan data terbatas.
- Public BA verification tidak menampilkan tanda tangan asli.
- Public verification page memakai `noindex, nofollow`.
- Token QR dan public document tidak boleh mudah ditebak.
- Login memiliki rate limit.
- Audit log aktif untuk create/update/delete/approve/reject/import/export.
- Error production tidak menampilkan stack trace sensitif.
- HTTPS wajib di production.
- Role default user adalah `USER`, bukan `ADMIN_GA`.

---

## Testing Checklist

### Functional Test

- Login/logout.
- Role access.
- CRUD master data.
- Create/edit asset.
- Upload foto/dokumen.
- Generate dan scan QR.
- Public asset verification tanpa login.
- Public BA verification tanpa login.
- Revoke public BA link.
- Request transfer.
- Approve/reject transfer.
- Release/receive dengan signature.
- Generate PDF serah-terima.
- Report asset rusak/hilang.
- Generate BA Kerusakan/Kehilangan.
- APAR inspection.
- Vehicle service.
- Dashboard summary.
- Export Excel/PDF.
- Import Excel.
- Audit log.

### Security Test

- User tanpa login tidak bisa membuka dashboard.
- `USER` tidak bisa mengakses master data admin.
- `VIEWER` tidak bisa create/update/delete.
- Route internal tetap protected.
- Public QR hanya menampilkan data terbatas.
- File private tidak bisa diakses langsung.
- Public BA tidak menampilkan tanda tangan asli.
- Server action menolak role tidak sesuai.
- Upload file executable ditolak.
- Error login tidak membocorkan detail sensitif.

---

## Deployment Notes

Rekomendasi awal:

| Area | Recommendation |
|---|---|
| App Hosting | Vercel |
| Database | Supabase PostgreSQL / Neon PostgreSQL |
| Storage | Supabase Storage |
| Domain | `gaca.nama-perusahaan.com` / `asset.nama-perusahaan.com` |
| Environment | development, staging, production |
| Backup | Provider backup + manual export berkala |

Production checklist:

- Repository GitHub siap.
- Environment variable production lengkap.
- Database production dibuat.
- Prisma migration dijalankan.
- Seed production dilakukan secara aman.
- Storage bucket dibuat private.
- Domain/subdomain diarahkan.
- Build production berhasil.
- Login production berhasil.
- Upload file production berhasil.
- Generate PDF production berhasil.
- QR scan production berhasil.
- Backup strategy aktif.

---

## Project Status

Current baseline:

```txt
Version  : 4.1 Development Ready
Scope    : MVP maintained
Focus    : Public Verification Update
UI Stack : MUI + MUI X + Toolpad Core
Target   : Internal production-ready asset control portal
```

---

## License

Internal company project.  
Update bagian ini sesuai kebijakan repository dan organisasi.

---

<div align="center">

**GACA** — Build asset control with clarity, security, and traceability.

</div>
