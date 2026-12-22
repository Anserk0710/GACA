# Audit kode GACA · 21 Desember 2026

## What this repo does — fungsi dan asumsi beban

GACA mencatat aset, pembelian, penanggung jawab, perpindahan, dan inspeksi alat pemadam api ringan (APAR). Staf dapat mengimpor Excel, mencetak QR, dan mengekspor laporan. Audit mengasumsikan beberapa staf dari cabang berbeda dapat mengedit bersamaan dan mengimpor hingga 500 baris per berkas. Angka ini mengikuti batas aplikasi, bukan pengukuran trafik produksi.

## Hasil implementasi dan review GACA-001 sampai GACA-020

**20 dari 20 tugas lulus verifikasi lokal.** Status centang berlaku untuk kode dan lingkungan uji. Penerapan produksi masih memerlukan pemeriksaan akun lama, penyimpanan persisten dan kecocokan skema sesuai [petunjuk pemasangan](../README.md#migrasi-mysql-dan-akun-awal). Uraian masalah, nomor baris dan hasil audit awal di bawah dipertahankan sebagai catatan sebelum perbaikan.

| Tugas | Perubahan | Hasil pengujian |
| --- | --- | --- |
| GACA-001 | [Callback JWT](../src/auth.ts) membaca status dan peran terkini. | Token lama mengikuti peran pembaca. Dengan sesi yang sama, unduhan berubah dari HTTP 200 ke 403 lalu 401 setelah akun dinonaktifkan. [Tes sesi](../tests/auth.test.ts) juga mencakup akun hilang dan ditangguhkan. |
| GACA-002 | [Seed](../prisma/seed.ts) membuat admin dan log bersama dalam transaksi ketika akun belum ada. | Sandi kosong gagal sebelum penulisan. Seed ulang dengan sandi berbeda mempertahankan hash, peran, status, ID dan satu log pembuatan. Akun ditangguhkan tetap ditangguhkan. |
| GACA-003 | [Penyimpanan privat](../src/features/assets/files.ts) dan handler `src/app/api/assets/[assetId]/[kind]/[id]/route.ts` memeriksa izin serta kecocokan ID. | [Tes berkas](../tests/asset-files.test.ts) memeriksa isi, nama, dan lokasi. Simulasi pemindahan dokumen lama dan restart berhasil. URL lama dan ID aset yang salah menghasilkan 404. |
| GACA-004 | [Konfigurasi Prisma](../prisma.config.ts) memakai [migrasi awal MySQL](../prisma/mysql/migrations/0_init/migration.sql). | MariaDB 11.8.6 sementara menghasilkan 28 tabel model dan menerima inspeksi APAR. Pada skema kedua berisi data sintetis, perbandingan skema bersih, penandaan awal dan deploy ulang mempertahankan data. |
| GACA-005 | [Formulir](../src/features/apar/InspectionForm.tsx) dan server memakai [validasi komponen yang sama](../src/features/apar/model.ts). | [Tes regresi](../tests/apar.test.ts) menolak semua komponen “Tidak Berlaku”. Satu komponen yang dinilai sudah cukup. Hasil “Tidak Baik” tetap memerlukan keterangan. Validasi berjalan sebelum paraf di formulir dan sebelum transaksi di server. |
| GACA-006 | Formulir menyimpan versi awal [aset](../src/features/assets/save-asset.ts) dan [detail APAR](../src/features/apar/actions.ts). Server menolak edit tanpa versi atau dengan versi lama. | Dua penyimpanan paralel dengan versi yang sama hanya menghasilkan satu keberhasilan untuk tiap jenis data. Harga dan jadwal hasil inspeksi tetap utuh saat formulir lama dikirim. Edit ulang dengan versi baru berhasil. |
| GACA-007 | Perubahan pengguna, enam modul master, arsip, QR, foto dan dokumen memakai transaksi yang sama dengan [log audit](../src/features/audit/create-audit-log.ts). | Saat database menolak log, perubahan cabang, akun, arsip, QR dan lampiran dibatalkan. Berkas unggahan yang gagal dibersihkan. Berkas yang gagal dihapus dari database tetap tersedia. Pembuatan 100 QR dan pengarsipan 100 aset menghasilkan 200 log. |
| GACA-008 | [Penyimpanan aset](../src/features/assets/save-asset.ts) menjaga APAR terdaftar tetap di APR. [Master tipe](../src/features/master-data/asset-types/actions.ts) memeriksa pemakaian tipe sebelum perpindahan kategori. | Edit manual dan konfirmasi impor ditolak saat memindahkan APAR dengan temuan terbuka. Perubahan induk tipe yang dipakai ditolak, sedangkan tipe bebas berhasil dipindah. |
| GACA-009 | [Pengelolaan akun](../src/features/users/actions.ts) mengunci akun pelaku dan target, memeriksa kembali admin aktif, serta menolak perubahan status atau peran sendiri. Formulir menonaktifkan kontrol terkait. | Edit nama sendiri berhasil. Penangguhan, penurunan peran dan penonaktifan sendiri ditolak. Saat dua admin saling mencabut akses secara serentak, satu admin aktif tetap tersedia. |
| GACA-010 | [Skema akun](../src/features/users/schemas.ts) menerima kembali hasil validasi sandi kosong. Pembuatan akun tetap mewajibkan sandi. | [Tes validasi](../tests/auth.test.ts) mencakup nilai kosong dan batas tujuh serta delapan karakter. Edit nama mempertahankan hash lama. Pembuatan akun tanpa sandi ditolak. |
| GACA-011 | [Skema pembelian](../src/features/assets/schemas.ts) dipakai formulir dan impor. Tanggal lama divalidasi sebagai tanggal kalender. Detail dan tampilan ringkas memperingatkan jika mata uang rusak. | [Tes pembelian](../tests/valuation.test.ts) dan [impor MariaDB](../tests/batch.test.ts) lulus untuk harga nol, desimal berlebih, kode mata uang, tahun kabisat, tanggal semu, dan garansi terbalik. |
| GACA-012 | [Pembaca Excel](../src/features/reports/excel.ts) menandai baris dengan nomor seri numerik, tanggal atau boolean sebelum pencocokan. | [Tes Excel](../tests/import.test.ts) menolak angka berformat `00000`, membedakan teks `00123` dan `123`, serta menerima sel kosong. |
| GACA-013 | Batas permintaan yang sudah ada sebesar 12 MiB dipertahankan. Form dan server berbagi batas berkas. UI menampilkan kesalahan ukuran dan kegagalan permintaan. | [Tes lampiran](../tests/asset-files.test.ts) dan uji HTTP lokal menerima PDF 2 dan 10 MiB serta JPEG 5 MiB. Kelebihan satu byte dari batas tiap jenis ditolak. |
| GACA-014 | [Label QR](../src/lib/utils/get-app-url.ts) memakai alamat publik khusus. Cetak ulang mempertahankan jalur dan token lama. [Panduan inventarisasi](../README.md#alamat-label-qr) tersedia. | [Tes URL](../tests/qr.test.ts) lulus. Pencarian di MariaDB dengan URL lama, hasil cetak ulang massal dan token menghasilkan aset yang sama untuk kedua jalur. |
| GACA-015 | [Kartu APAR](../src/features/apar/data.ts) menampilkan waktu penyelesaian menurut hari di Makassar. Tanggal kalender tetap utuh. | [Tes APAR](../tests/apar.test.ts) lulus di UTC dan Asia/Makassar pada 23.59.59, 00.00 dan 00.30 WITA. |
| GACA-016 | [Pembuatan aset](../src/features/assets/save-asset.ts), APAR dan impor mengulang seluruh transaksi hingga tiga percobaan untuk konflik kode atau konflik transaksi aset. | [Tes MariaDB](../tests/batch.test.ts) memeriksa dua kode berbeda, dua log, satu percobaan pada konflik serial, serta dua impor serentak. Dua APAR serentak memperoleh akhiran 0001 dan 0002. |
| GACA-017 | [Laporan](../src/features/reports/report.ts) sudah memakai `bigint`. Ditambahkan tes jumlah dan label bersama untuk layar, PDF dan cetak. | [Tes laporan](../tests/report.test.ts) menghasilkan 9.999.999.999.999.900 sen untuk 100 harga maksimum. Tambahan satu sen tetap terlihat. |
| GACA-018 | [Pembatas login](../src/lib/security/login-limit.ts) memakai penghitung di MySQL/MariaDB untuk akun dan sumber. Ambang berlaku sebelum pemeriksaan sandi. | [Tes batas](../tests/login-limit.test.ts) memeriksa permintaan serentak, header, ambang dan pemulihan. Dua proses Node terpisah menerima tepat 5 dari 8 permintaan untuk akun uji yang sama. |
| GACA-019 | [Impor](../src/features/reports/import-assets.ts) membaca serial unik sekaligus. Untuk Unicode, satu kueri tambahan mengelompokkan nilai menurut aturan indeks. Pratinjau, konfirmasi dan pemulihan memakai aturan yang sama. | [Tes impor](../tests/batch.test.ts) mencatat satu `asset.findMany` dan nol `asset.findUnique` untuk 1 dan 500 serial biasa. Tes juga mencakup serial kosong, duplikat, beda kapitalisasi, A dan Ａ, serta perubahan setelah pratinjau. |
| GACA-020 | Dihapus `src/app/page.module.css` dan `src/lib/auth/optional-auth.ts` setelah pencarian referensi. | HTTP lokal pada build produksi mengalihkan `/` ke `/login` tanpa sesi dan `/dashboard` dengan sesi. QR valid memberi HTTP 200 pada keduanya. Tautan detail internal hanya muncul untuk pengguna berizin. |

**Review Ponytail GACA-016–020** — 34 dari 34 tes lulus dengan MariaDB 11.8.6 sementara. Lint, TypeScript, pemeriksaan selisih skema Prisma dan build produksi lulus. Build Turbopack pertama berhenti akibat kesalahan proses. Pengulangan dengan `RAYON_NUM_THREADS=2` berhasil. Pengujian mencakup dua penulis serentak serta impor, pembaruan dan pembatalan 1.000 baris. Uji APAR memakai izin simulasi. Uji HTTP memakai sesi sintetis. Pengujian Auth.js dengan pemeriksa sandi tiruan memastikan percobaan keenam ditolak sebelum bcrypt dan akses pulih setelah penghitung kedaluwarsa.

**Hasil peninjauan** — Adapter mengembalikan `P2002` dengan indeks `Asset_assetCode_key` untuk duplikasi kode dan `Asset_serialNumber_key` untuk serial. Hanya indeks kode yang memicu pengulangan pada `P2002`. Dua impor serentak juga menghasilkan `P2034` saat database membatalkan transaksi yang saling menunggu. Jalur pembuatan mengulangi konflik transaksi tersebut untuk model Asset. Konfirmasi impor tetap memakai transaksi batch dan pemeriksaan versi yang sudah berlaku. Nilai laporan tidak memerlukan perhitungan kedua.

**Sebelum penerapan** — Baca [batas login](../README.md#batas-login). Terapkan migrasi `20261222_login_limit` sebelum aplikasi baru menerima trafik. Kebijakan awal menghitung 5 pemeriksaan per akun aktif dan 60 permintaan per sumber dalam satu menit, termasuk login berhasil. Jika proksi belum dipercaya, batas sumber dipakai bersama. Konfigurasi proksi, label fisik, MySQL produksi dan beban produksi belum diverifikasi.

**Review Ponytail GACA-011–015** — Sebanyak 32 dari 32 tes lulus dengan MariaDB 11.8.6 sementara dan isolasi proses bawaan sesuai README. Lint, pemeriksaan tipe, build produksi dan lima pemeriksaan lokal di bawah lulus. Jangan gabungkan `BATCH_TEST_URL` dan `--test-isolation=none` karena klien Prisma dari tes sesi memakai alamat uji berbeda dan menyebabkan tes impor kehabisan waktu.

Uji HTTP memakai Server Action minimal pada build produksi Next.js 16.2.6 lokal dengan konfigurasi dan penyimpanan proyek. Uji QR memakai izin simulasi dan data sintetis. Proksi produksi, ponsel, inventaris label fisik dan data produksi belum diperiksa.

**Review Ponytail GACA-001–010** — Seluruh 18 tes otomatis, lint, pemeriksaan tipe dan build produksi pada salinan sementara lulus. Pengujian GACA-006–010 menggunakan MariaDB 11.8.6 sementara, data sintetis dan fungsi server asli. Sesi dan penyegaran cache Next.js disimulasikan. Pengujian kegagalan memakai pemicu database yang menolak penulisan log. Pengujian massal mencakup batas 100 aset per operasi QR dan arsip. Pengujian ini tidak mengukur latensi produksi atau impor 500 baris.

**Batas penerapan** — Kunci baris menggunakan sintaks MySQL/MariaDB. Metadata alamat IP dan agen pengguna dibatasi 191 karakter sesuai skema. Sistem berkas terpisah dari transaksi database sehingga kegagalan penghapusan fisik setelah transaksi dicatat di log server. Belum ada pengujian dua browser fisik atau data produksi.

## Rencana kerja audit awal

| Urutan kerja | Kode tugas | Sasaran |
| --- | --- | --- |
| Sebelum rilis | GACA-001–004 | Sesi, akun awal, lampiran, dan pemasangan MySQL |
| Sebelum perubahan data berikutnya | GACA-005–010 | Hasil inspeksi, benturan edit, log, hubungan data, dan akun |
| Sebelum uji penerimaan | GACA-011–017 | Pembelian, Excel, unggah, QR, tanggal, nomor aset, dan total |
| Penguatan dan pemeliharaan | GACA-018–020 | Pembatasan login, biaya impor, dan pembersihan |

Setiap kotak adalah satu tugas. Gunakan kode seperti `GACA-006` pada tiket dan nama tes. Centang setelah perbaikan serta uji penerimaan lulus. Potongan kode menunjukkan inti perubahan dan perlu dipadukan dengan fungsi yang dirujuk. Semua lokasi relatif terhadap akar repositori.

**Cara membaca bukti** · **Lokal** berarti fungsi asli dijalankan dengan data sintetis. **Simulasi** memakai pengganti klien transaksi di memori. **Sumber** menunjukkan jalur kode yang diperiksa dan dampak yang diperkirakan. **Paket** merujuk berkas distribusi dependensi terpasang. Skenario di bagian **Uji** adalah kriteria penerimaan untuk perbaikan mendatang.

## Must fix — wajib diperbaiki

### 1. Sesi tetap memakai hak akses lama

- [x] **GACA-001** · Sumber · `src/auth.ts:16–19,39–47,80–97`, `src/lib/auth/assert-permission.ts:4–15`, `src/lib/auth/require-auth.ts:5–12`, `src/features/users/actions.ts:151–175,202–217`
- **Alur** — Saat masuk, Auth.js menyimpan peran dalam token sesi JWT. Masa sesi dikonfigurasi delapan jam.
- **Masalah** — Setelah admin menonaktifkan atau menurunkan peran staf, pemeriksaan umum masih membaca peran lama dari token. Inspeksi APAR memeriksa ulang akun, tetapi tindakan seperti `updateAsset` hanya memakai pemeriksaan umum.
- **Dampak** — Sesi yang masih berlaku dapat terus mengubah data dengan hak lama.
- **Perbaikan** — Validasi akun di callback `jwt` setiap kali sesi dibaca. Setelah memperoleh ID dari `user?.id ?? token.id`, tolak ID kosong, ambil `status` dan `role` terkini, lalu gunakan `if (!account || account.status !== "ACTIVE") return null` dan `token.role = account.role`. Lihat [mekanisme sesi Auth.js](https://authjs.dev/concepts/session-strategies).
- **Uji** — Masuk sebagai admin GA di browser A. Di B ubah perannya menjadi pembaca, lalu nonaktifkan akunnya. Permintaan simpan dari A harus ditolak sejak perubahan peran, dan sesi A harus berakhir setelah akun dinonaktifkan.

### 2. Seed dapat mengaktifkan kembali admin dan mengganti sandinya

- [x] **GACA-002** · Sumber · `prisma/seed.ts:18–60`, `.env.example:11–14`, `README.md:96–99,223–225`
- **Alur** — Skrip pengisian awal mencari pengguna berdasarkan email dan menulis data admin.
- **Masalah** — Ketika variabel tidak diatur, nilai bawaan dalam kode lolos syarat panjang sandi. Jika email sudah ada, cabang `update` mengganti hash sandi, peran, dan status lalu mencatat `CREATE`.
- **Dampak** — Menjalankan seed ulang dapat membatalkan perubahan sandi atau mengaktifkan kembali akun yang sengaja ditangguhkan.
- **Perbaikan** — Wajibkan email dan sandi eksplisit saat membuat akun baru. Jika email sudah ada, jangan ubah kredensial maupun haknya, hentikan bila akun tidak cocok dengan admin yang dimaksud, dan hanya catat `CREATE` saat akun dibuat. Hapus nilai sandi siap pakai dari contoh konfigurasi dan rotasi akun yang pernah memakai nilai bawaan.
- **Uji** — Pada basis data uji, pastikan nilai kosong gagal sebelum penulisan. Jalankan seed dua kali dan periksa bahwa hash, peran, status, serta jumlah log pembuatan akun tidak berubah pada eksekusi kedua.

### 3. Foto dan faktur memakai jalur berkas publik

- [x] **GACA-003** · Sumber · `src/features/assets/actions.ts:688–743,764–802,940–965`, `src/features/assets/components/AssetDetailClient.tsx:390–392,486–491`, `README.md:213`
- **Alur** — Server memeriksa izin saat unggah, menyimpan isi di `public/uploads`, lalu memberikan tautan langsung ke browser.
- **Masalah** — Jika server menyajikan direktori itu secara statis, pembukaan tautan faktur tidak melewati pemeriksaan sesi. Jenis file saat unggah bergantung pada `file.type` dan ekstensi dari nama asli.
- **Dampak** — Tautan yang diteruskan berpotensi membuka dokumen di luar izin aplikasi. Keterjangkauan berkas produksi belum diuji.
- **Perbaikan** — Simpan di penyimpanan privat yang persisten, periksa isi dan jenis file di server, lalu tentukan ekstensi dari jenis yang lolos. Sajikan melalui handler berdasarkan ID yang memeriksa `assets_view_all` dan relasi aset, pindahkan berkas lama setelah verifikasi salinan, lalu tutup akses statis lama. Ikuti [panduan unggah OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
- **Uji** — Gunakan faktur sintetis lama dan baru. Pengguna berizin dapat membukanya setelah restart, pengguna anonim dan tanpa izin ditolak, URL statis lama tidak menyajikan file, dan isi yang tidak cocok dengan jenisnya ditolak.

### 4. Instalasi MySQL diarahkan ke riwayat migrasi PostgreSQL

- [x] **GACA-004** · Sumber dan lokal · `prisma/schema.prisma:1–8`, `prisma/migrations/migration_lock.toml:3`, `prisma/migrations/20260515072534_phase_2_fix/migration.sql:1–11`, `prisma.config.ts:7–14`, `README.md:96–99,132–135`
- **Alur** — README meminta instalasi baru menjalankan `npm run prisma:migrate`. Konfigurasi menunjuk ke riwayat PostgreSQL sedangkan skema dan adapter menggunakan MySQL.
- **Masalah** — Riwayat memuat `CREATE TYPE ... AS ENUM` PostgreSQL. Skrip `prisma/mysql/20261221_apar.sql` hanya menambah kolom ke tabel yang sudah ada.
- **Dampak** — Instalasi kosong tidak bisa dibentuk dengan urutan terdokumentasi. Lolosnya `prisma validate` hanya memastikan skema dapat dibaca.
- **Perbaikan** — Arsipkan riwayat lama secara terpisah, arahkan konfigurasi ke riwayat MySQL, dan tinjau SQL awal dari `npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script`. Untuk basis data lama, bandingkan skema salinan dengan SQL awal dan selesaikan perbedaan sebelum [menandai migrasi awal sudah diterapkan](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining).
- **Uji** — Jalankan `prisma migrate deploy` pada MySQL kosong dan salinan berisi data secara terpisah. Pastikan 28 tabel model tersedia, data lama tetap utuh, inspeksi dapat disimpan, dan penerapan kedua tidak mengubah skema.

### 5. Inspeksi tanpa satu pun komponen dinilai menghasilkan “Baik”

- [x] **GACA-005** · Lokal dan sumber · `src/features/apar/InspectionForm.tsx:119–134`, `src/features/apar/model.ts:12–15,70–92`, `src/features/apar/actions.ts:125–148`
- **Alur** — Petugas memilih kondisi tabung, selang, tuas, dan breket. Server memajukan jadwal setelah inspeksi.
- **Masalah** — Empat pilihan “Tidak Berlaku” lolos validasi dan menghasilkan `hasIssue === false`. Server memetakan nilai tersebut ke “Baik”.
- **Dampak** — Kartu inspeksi dapat mencatat hasil positif dan memajukan jadwal meski tidak ada komponen yang dinilai.
- **Perbaikan** — Tambahkan aturan minimum pada `inspectionSchema` dan tampilkan pesannya sebelum petugas menandatangani. Usulan aturan ini perlu diselaraskan dengan prosedur inspeksi internal.

```ts
.refine(data => keys.some(key => data[key] !== "Tidak Berlaku"), {
  message: "Nilai setidaknya satu komponen APAR.",
  path: ["bodyCondition"],
})
```

- **Uji** — Tambahkan kasus ke `tests/apar.test.ts`. Empat pilihan “Tidak Berlaku” harus ditolak tanpa rekaman atau perubahan jadwal. Satu komponen yang tidak berlaku tetap boleh, dan “Tidak Baik” tetap memerlukan keterangan.

### 6. Formulir lama dapat menghapus pembelian atau menimpa jadwal APAR

- [x] **GACA-006** · Simulasi aset dan sumber APAR · `src/app/(dashboard)/assets/[id]/edit/page.tsx:69–74`, `src/features/assets/components/AssetForm.tsx:267–273`, `src/features/assets/actions.ts:569–578`, `src/features/assets/save-asset.ts:328–342,370–394`, `src/features/apar/AparForm.tsx:74–84`, `src/features/apar/actions.ts:66–84,138–148`
- **Alur** — Impor meneruskan versi `updatedAt` ke `saveAsset`. Form edit biasa tidak mengirimnya, dan formulir APAR menulis ulang jadwal melalui `upsert`.
- **Masalah** — Dua tab membuka aset tanpa pembelian. A menambah harga, B hanya mengganti nama dari formulir lama. Simulasi B merekam `updatedAt: undefined` dan panggilan `assetPurchase.deleteMany`. Pada APAR, jadwal lama 22 Desember masih lolos setelah inspeksi 21 Desember memajukan jadwal ke 21 Januari.
- **Dampak** — Harga yang baru disimpan dapat hilang atau jadwal kembali ke tanggal lama tanpa peringatan.
- **Perbaikan** — Kirim versi saat formulir dibuka dan wajibkan pada edit. Gunakan `where: { id, updatedAt: expectedUpdatedAt }` saat menulis aset maupun detail APAR, pisahkan pembuatan detail baru, dan minta muat ulang jika versi berbeda. Contoh penerapannya tersedia di `src/features/reports/import-assets.ts:84–90,158–164`.
- **Uji** — Jalankan kedua skenario dengan dua sesi. Penyimpanan kedua harus ditolak tanpa mengubah pembelian, jadwal, atau log sukses. Buka ulang dan pastikan edit baru berhasil.

### 7. Data tersimpan walau layar melaporkan kegagalan audit

- [x] **GACA-007** · Sumber dan SQL lokal · `src/features/users/actions.ts:116–147`, `src/features/master-data/branches/actions.ts:75–95`, `src/features/assets/actions.ts:604–644,772–802,948–965`, `src/features/qr/actions.ts:258–281,321–353`, `src/features/audit/create-audit-log.ts:73–100`, `prisma/schema.prisma:940–960`
- **Alur** — Sejumlah tindakan menyimpan perubahan, kemudian menulis log dengan koneksi terpisah. Pola ini juga muncul pada enam modul master data.
- **Masalah** — Bila log gagal, blok penanganan kesalahan mengembalikan kegagalan setelah data tersimpan. Contoh yang perlu diuji pada MySQL mode ketat ialah teks `userAgent` 220 karakter untuk kolom hasil skema `VARCHAR(191)`.
- **Dampak** — Operator mengulangi aksi yang sebenarnya berhasil. Data dan jejak audit bisa berbeda.
- **Perbaikan** — Gunakan satu `db.$transaction` untuk membaca nilai lama, menulis data, dan memanggil `createAuditLog(input, tx)` seperti `src/features/assets/save-asset.ts:426–442`. Sesuaikan kapasitas metadata, bersihkan berkas baru jika transaksi batal, dan hapus berkas lama setelah transaksi berhasil dengan pencatatan jika penghapusan gagal.
- **Uji** — Simulasikan log gagal pada perubahan cabang, akun, arsip, QR dan lampiran. Pastikan tidak ada perubahan parsial atau berkas yatim. Saat berhasil harus ada tepat satu log untuk tiap aksi yang diuji.

### 8. Perubahan kategori dapat menyembunyikan APAR atau merusak relasi tipe

- [x] **GACA-008** · Sumber · `src/features/assets/components/AssetForm.tsx:340–357`, `src/features/assets/save-asset.ts:173–179,335–374`, `src/features/apar/data.ts:6–14,73–85`, `src/features/master-data/asset-types/actions.ts:110–126`
- **Alur** — Modul APAR mengambil aset kategori `APR`. Aset menyimpan ID kategori dan tipe secara terpisah.
- **Masalah** — Mengganti kategori dan tipe tabung terdaftar ke furnitur mengeluarkannya dari daftar serta detail APAR, termasuk temuan terbuka. Memindahkan tipe yang sudah dipakai ke kategori lain dapat membuat edit berikutnya gagal dengan `TYPE_NOT_MATCH_CATEGORY`.
- **Dampak** — Riwayat masih tersimpan, tetapi staf kehilangan akses lewat modul APAR. Aset lain bisa gagal diperbarui.
- **Perbaikan** — Periksa keberadaan `aparDetail` dalam transaksi `saveAsset` dan tolak perpindahan keluar `APR` bagi unit terdaftar, termasuk lewat impor. Tolak perubahan induk tipe yang masih dirujuk aset dalam transaksi master data.
- **Uji** — Coba edit dan impor tabung dengan temuan terbuka. Pastikan tetap dapat dilacak. Pemindahan tipe yang dipakai harus ditolak, sedangkan tipe bebas tetap dapat dipindah.

### 9. Admin dapat menonaktifkan akun sendiri lewat Edit

- [x] **GACA-009** · Sumber · `src/features/users/UsersClient.tsx:112–128`, `src/features/users/actions.ts:151–175,202–208`, `src/features/auth/permissions.ts:15–18`
- **Alur** — Tombol Nonaktifkan menolak akun yang sedang digunakan. Form Edit juga mengizinkan perubahan peran serta status.
- **Masalah** — Admin tunggal dapat mengisi sandi valid dan memilih status nonaktif atau menurunkan perannya sendiri. `updateUser` tidak menjalankan pemeriksaan yang ada di `deactivateUser`.
- **Dampak** — Setelah sesi berakhir, tidak ada admin aktif yang dapat memulihkan akun dari menu pengguna.
- **Perbaikan** — Terapkan aturan server yang sama pada kedua jalur. Cegah kehilangan admin aktif terakhir, termasuk saat dua admin mengubah akun secara bersamaan. Nonaktifkan opsi yang dilarang di UI.
- **Uji** — Uji edit nama sendiri, penangguhan sendiri, penurunan peran admin terakhir, dan perubahan serentak. Nama tetap dapat disimpan dan minimal satu admin aktif harus tersisa.

### 10. Edit pengguna tanpa mengganti sandi ditolak

- [x] **GACA-010** · Lokal · `src/features/users/schemas.ts:5–12`, `src/features/users/UsersClient.tsx:139–145`, `src/features/master-data/shared/MasterCrudPage.tsx:118–125,186–193`, `src/features/users/actions.ts:109–114,153–169`
- **Alur** — Form mengirim hasil validasi Zod ke server. Server memvalidasi ulang sebelum menyimpan.
- **Masalah** — Pengujian `zodResolver` mengubah sandi kosong menjadi `null`. Validasi kedua mengharapkan string atau `undefined` dan mengembalikan `invalid_type`.
- **Dampak** — Perubahan nama atau peran gagal walaupun sandi lama seharusnya dipertahankan.
- **Perbaikan** — Ganti `.optional()` pada sandi dengan `.nullish()` agar hasil transformasi diterima kembali. Pertahankan kewajiban sandi di `createUser` dan jangan tulis hash saat sandi kosong.
- **Uji** — Tambahkan `assert.ok(userSchema.safeParse(userSchema.parse(editTanpaSandi)).success)`. Pastikan hash tidak berubah saat edit, pengguna baru tanpa sandi ditolak, dan sandi terlalu pendek tetap gagal.

### 11. Nilai pembelian yang lolos formulir dapat menggagalkan halaman detail

- [x] **GACA-011** · Lokal · `src/features/assets/schemas.ts:47–77,104–118`, `src/features/assets/save-asset.ts:122–130,260–267`, `src/features/assets/components/AssetDetailClient.tsx:67–73,348–352`, `src/features/reports/import-assets.ts:51–69,121–138`
- **Alur** — Form dan impor sama-sama menyimpan pembelian. Impor menambahkan aturan yang belum dipakai form.
- **Masalah** — Dengan harga terisi, mata uang `12!` lolos skema lalu memicu `RangeError` di `Intl.NumberFormat`. Skema juga menerima harga `19.999` dan tanggal `2026-02-30` yang berubah menjadi 2 Maret saat dikonversi ke `Date`.
- **Dampak** — Detail aset dapat gagal ditampilkan. Tanggal, harga, dan rentang garansi bisa berbeda dari maksud pengguna.
- **Perbaikan** — Satukan aturan berikut dalam skema bersama. Pertahankan pemeriksaan rentang garansi dan tanggal minimum, ubah tanggal lama di jalur impor menjadi `YYYY-MM-DD` sebelum validasi, dan tampilkan angka beserta peringatan untuk kode mata uang lama yang tidak valid.

```ts
const currency = z.string().trim().regex(/^[A-Za-z]{3}$/).toUpperCase()
const price = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/)
const date = z.iso.date().refine(value => value >= "1000-01-01")
```

- **Uji** — Cek kedua jalur dengan mata uang `idr`, `12!`, harga nol, tiga desimal, tahun kabisat, tanggal semu dan garansi terbalik. Nilai kosong yang opsional tetap diterima. Data lama yang rusak tetap bisa dibuka untuk diperbaiki.

### 12. Nomor seri Excel bisa menunjuk aset yang keliru

- [x] **GACA-012** · Lokal · `src/features/reports/excel.ts:88–110`, `src/features/reports/import-assets.ts:72–90,158–164`, `tests/import.test.ts:5–18`
- **Alur** — Pratinjau memakai nomor seri untuk mencocokkan aset lama. Pengguna dapat menyetujui pembaruan.
- **Masalah** — Pada sel E2 bernilai angka `123` dengan format `00000`, Excel menampilkan `00123` sedangkan `readExcel` menghasilkan `123`. Tes lama hanya menguji string berawalan nol.
- **Dampak** — Jika aset `123` juga ada, persetujuan pembaruan dapat mengenai aset berbeda.
- **Perbaikan** — Setelah memeriksa sel kosong, tolak nomor seri yang disimpan sebagai angka atau tanggal dan berikan pesan per baris. Pertahankan kolom teks pada templat.

```ts
if (key === "serialNumber" && (typeof value === "number" || value instanceof Date)) {
  throw new Error(`Baris ${line} harus menyimpan nomor seri sebagai teks.`)
}
```

- **Uji** — Buat buku kerja dalam memori dengan E2 berupa angka berformat, teks `00123`, teks `123`, dan sel kosong secara bergantian. Kasus pertama ditolak sebelum pencocokan. Dua nilai teks tetap berbeda dan sel kosong mengikuti aturan aset baru.

### 13. Ukuran unggahan melebihi batas permintaan Next.js

- [x] **GACA-013** · Paket dan sumber · `next.config.ts:3–5`, `src/features/assets/components/AssetDetailClient.tsx:218–224`, `src/features/assets/actions.ts:764–770,940–946`, bukti **REA-01** di bawah
- **Alur** — Form mengirim isi file lewat Server Action. Batas aplikasi adalah 5 MiB untuk foto dan 10 MiB untuk dokumen.
- **Masalah** — Paket Next.js 16.2.6 yang terpasang membatasi seluruh isi permintaan secara bawaan pada 1.048.576 byte. PDF 2 MiB sudah melebihi batas sebelum validasi aplikasi.
- **Dampak** — Unggahan yang sesuai ketentuan aplikasi dapat ditolak lebih awal. Permintaan HTTP sesungguhnya belum dijalankan.
- **Perbaikan** — Jika tetap menggunakan Server Actions, atur `experimental: { serverActions: { bodySizeLimit: "11mb" } }` di `nextConfig` untuk menyisakan ruang bagi formulir. Periksa batas platform dan proksi, pertahankan batas per file, dan tangani kegagalan permintaan di UI. Opsi ini berlaku untuk seluruh [Server Actions Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions).
- **Uji** — Di lingkungan setara produksi, coba PDF 2 dan 10 MiB serta foto 5 MiB. Pastikan file tepat di batas diterima dan file melebihi batas masing-masing mendapat pesan yang jelas.

### 14. Label QR bisa tercetak dengan alamat internal

- [x] **GACA-014** · Lokal · `README.md:110–112`, `.env.example:8–9`, `src/lib/utils/get-app-url.ts:1–16`, `src/features/qr/actions.ts:100–105,242–258`
- **Alur** — URL lengkap disimpan ketika QR dibuat dan dipakai lagi saat label dicetak.
- **Masalah** — README mengarahkan pengguna mengisi `NEXT_PUBLIC_APP_URL`. Fungsi membaca `APP_URL`, lalu `NEXTAUTH_URL`, lalu localhost. Saat alamat autentikasi dan alamat publik berbeda, uji menghasilkan host autentikasi.
- **Dampak** — Ponsel di luar jaringan internal dapat gagal membuka label. Mengubah konfigurasi saja tidak mengganti URL yang tersimpan.
- **Perbaikan** — Gunakan URL publik khusus untuk label, validasi sebelum membuat QR, dan hentikan pembuatan di produksi jika alamat tidak valid. Inventarisasi label lama dan pertahankan token saat memindahkan host atau mengatur pengalihan.
- **Uji** — Beri alamat autentikasi dan publik berbeda, dengan dan tanpa garis miring akhir. QR baru harus menuju host publik. Cek pemindaian label lama dan baru setelah perubahan.

### 15. Tanggal penyelesaian temuan mundur sehari di WITA

- [x] **GACA-015** · Lokal · `src/features/apar/actions.ts:180–190`, `src/features/apar/data.ts:115–122`, `src/features/apar/model.ts:34–40`, `src/features/apar/AparDetail.tsx:186–189`
- **Alur** — Penutupan menyimpan waktu kejadian. Kartu mengambil tanggal dengan memotong teks waktu UTC.
- **Masalah** — `dateText(new Date("2026-12-21T00:30:00+08:00"))` menghasilkan `2026-12-20`. Modul memakai zona Makassar untuk menentukan hari ini.
- **Dampak** — Tindak lanjut antara pukul 00.00 dan 07.59 WITA dapat tampil pada hari sebelumnya.
- **Perbaikan** — Ubah fungsi menjadi `today(date = new Date())` dan format argumen tersebut dengan zona `Asia/Makassar`. Gunakan `resolved: resolvedAt ? today(resolvedAt) : ""`. Pertahankan `dateText` untuk tanggal kalender murni.
- **Uji** — Jalankan tes sebelum dan sesudah tengah malam WITA dengan proses di UTC dan Makassar. Pastikan tanggal inspeksi, kedaluwarsa, dan jadwal tidak bergeser.

### 16. Pembuatan aset bersamaan dapat memilih kode yang sama

- [x] **GACA-016** · Simulasi · `src/features/assets/save-asset.ts:270–325,376–385`, `prisma/schema.prisma:348–354`, `src/features/assets/actions.ts:543–565`, `src/features/apar/actions.ts:46–64`, `src/features/reports/import-assets.ts:156–176`
- **Alur** — Pembuat kode membaca nomor terbesar, memeriksa kandidat, lalu menyisipkan aset. Kolom kode memiliki aturan unik di database.
- **Masalah** — Dua pemanggilan dengan keadaan awal kosong dan awalan sama menghasilkan akhiran `0001`. Transaksi lain bisa menyimpan kandidat di antara pemeriksaan dan penyisipan.
- **Dampak** — Aturan unik mencegah dua kode sama tersimpan, tetapi satu pembuatan sah dapat gagal dan ditampilkan sebagai duplikat.
- **Perbaikan** — Ulangi seluruh transaksi dalam batas kecil hanya jika konflik unik benar-benar mengenai `assetCode`. Pastikan cara mengenali nama indeks sesuai dengan galat adapter MariaDB. Jangan ulangi konflik nomor seri. Terapkan pada pembuatan manual, APAR, serta impor.
- **Uji** — Jalankan dua pembuatan paralel dengan awalan sama dan serial berbeda pada MySQL uji. Keduanya harus berhasil dengan kode berbeda. Serial yang sama tetap harus ditolak tanpa log ganda.

### 17. Total laporan kehilangan ketelitian untuk nilai besar

- [x] **GACA-017** · Lokal, kasus batas · `prisma/schema.prisma:416`, `src/features/reports/actions.ts:89–92`, `src/features/reports/report.ts:40–59`, `src/features/reports/export.ts:30–34`, `tests/report.test.ts:23–38`
- **Alur** — Kolom harga memuat 12 digit sebelum koma dan dua digit setelahnya. Laporan menjumlahkan satuan terkecil dengan tipe JavaScript `number`.
- **Masalah** — Uji 100 baris senilai `999999999999.99` menghasilkan **IDR 99.999.999.999.999,08**. Nilai tepat adalah **IDR 99.999.999.999.999,00**.
- **Dampak** — Ringkasan layar, cetak, dan PDF dapat berselisih jika jumlah melampaui batas bilangan bulat aman. Belum ada bukti bahwa data operasional mencapai nilai ini.
- **Perbaikan** — Dari teks `toFixed(2)`, gunakan `BigInt(row.price.replace(".", ""))` dan akumulator `Record<string, bigint>` dengan nilai awal `BigInt(0)`. Format bagian bulat dan sisa pembagian 100 secara terpisah tanpa mengonversi total kembali menjadi `number`.
- **Uji** — Perbarui ekspektasi tipe di `tests/report.test.ts`. Pastikan 100 baris di atas menghasilkan `BigInt("9999999999999900")` dalam satuan terkecil. Pertahankan tes 0,10 + 0,20 dan pemisahan mata uang.

## Should fix — perlu diperbaiki

### 18. Pembatasan percobaan login belum dapat dibuktikan

- [x] **GACA-018** · Sumber, konfigurasi luar belum diketahui · `README.md:209–214`, `src/app/api/auth/[...nextauth]/route.ts:1–3`, `src/auth.ts:29–57`, `src/lib/security/password.ts:1–11`
- **Alur** — README menyatakan bahwa login dibatasi. Handler meneruskan permintaan ke Auth.js dan akun aktif melewati pemeriksaan bcrypt.
- **Masalah** — Tidak ditemukan pengaturan pembatasan di jalur tersebut atau konfigurasi repositori. Belum diketahui apakah proksi produksi menjalankannya.
- **Dampak** — Jika tidak ada kontrol di luar aplikasi, percobaan berulang untuk akun aktif terus memicu pemeriksaan sandi yang membutuhkan komputasi.
- **Perbaikan** — Verifikasi konfigurasi penerapan dan dokumentasikan bukti kontrol yang sudah ada. Jika belum ada, gunakan pembatasan percobaan bersama lintas proses, berdasarkan akun dan sumber permintaan tepercaya, dengan masa tunggu serta pesan umum. Lihat [panduan autentikasi OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling).
- **Uji** — Dengan penghitung dan jam tiruan, pastikan permintaan di atas ambang kebijakan dihentikan sebelum bcrypt, dua proses berbagi batas yang sama, dan akun normal pulih setelah masa tunggu.

### 19. Pratinjau impor mencari nomor seri satu per satu

- [x] **GACA-019** · Sumber · `src/features/reports/excel.ts:35–37,110–116`, `src/features/reports/import-assets.ts:40–46,78–89,139–164`, `src/features/reports/ImportDialog.tsx:41–51,74–82`
- **Alur** — Pratinjau dan konfirmasi memanggil `processRows`. Di dalam perulangan setiap baris berseri menunggu `findUnique`.
- **Masalah** — Untuk 500 baris valid dengan serial berbeda, pratinjau memanggil pencarian aset 500 kali secara berurutan. Konfirmasi semua baris mengulang pencarian. Ini hitungan pemanggilan dari kode, tanpa pengukuran latensi.
- **Dampak** — Waktu tunggu meningkat mengikuti jumlah baris dan jarak jaringan ke database.
- **Perbaikan** — Ambil serial unik sekaligus dengan `findMany({ where: { serialNumber: { in: serials } }, include: { purchase: true } })` pada pratinjau. Cocokkan menurut aturan perbandingan MySQL dan gunakan pencarian langsung untuk kecocokan ambigu. Pertahankan pengecekan versi terbaru dan transaksi per baris saat konfirmasi.
- **Uji** — Hitung panggilan klien untuk 1 dan 500 serial unik yang sama persis dengan data uji. Target satu pembacaan kelompok untuk serial pada pratinjau. Bandingkan keluaran untuk huruf besar-kecil, duplikat, serial kosong, dan perubahan di antara kedua tahap.

## Nice to have — pemeliharaan

### 20. Dua berkas lama tidak memiliki pemanggil

- [x] **GACA-020** · Sumber · `src/app/page.module.css:1–142`, `src/lib/auth/optional-auth.ts:1–22`, `src/app/page.tsx:1–12`
- **Alur** — Halaman akar hanya mengalihkan pengguna. Halaman verifikasi membaca sesi langsung melalui `auth()` di `src/features/qr/actions.ts:407–420`.
- **Masalah** — Pencarian nama berkas dan kedua fungsi di seluruh kode, tes, dokumentasi awal, dan konfigurasi tidak menemukan referensi dari luar definisi. Saat aturan sesi berubah, helper lama masih terlihat sebagai jalur otorisasi yang dapat dipakai.
- **Dampak** — Ada 164 baris tambahan untuk dipelihara, termasuk pengecekan sesi lain yang dapat menyimpang dari GACA-001.
- **Perbaikan** — Hapus kedua berkas setelah GACA-001 selesai apabila tidak ada pemanggil baru. Tidak ada dependensi yang perlu diganti.
- **Uji** — Jalankan `git grep -nE 'page[.]module|optional-auth|getOptionalSession|optionalHasPermission' -- src tests`, lint, TypeScript, dan build. Verifikasi pengalihan `/` dan halaman QR dengan serta tanpa sesi.

## Bukti dan cakupan audit awal

Snapshot pada commit `7164aea` mencakup perubahan lokal yang sudah ada di `src/lib/prisma/db.ts`. Inventaris mencakup 120 berkas terlacak di `src`, 22 halaman, satu handler API Auth.js, sembilan modul fitur, konfigurasi build, dependensi langsung, skema, seed, riwayat migrasi, serta empat berkas tes. Audit memprioritaskan jalur input, izin, penyimpanan, dan keluaran. Tidak ada perubahan kode aplikasi maupun data operasional.

| Pertanyaan | Hasil | Cakupan bukti |
| --- | --- | --- |
| Apakah kode dapat dikompilasi dan tes lama tetap lulus? | Terjawab | Node 26.15.0, Next.js 16.2.6, Prisma 7.8.0. Lihat hasil perintah di bawah. |
| Apakah instalasi baru dan lama memiliki jalur migrasi konsisten? | Sebagian | Perbedaan provider terbukti. SQL awal dihasilkan di memori. Belum diterapkan ke MySQL. |
| Apakah perubahan peran, data master, aset, lampiran dan QR konsisten? | Sebagian | Pemeriksaan halaman, tindakan server, helper, skema dan pemanggil. Pengujian fungsi lokal serta transaksi tiruan untuk jalur terpilih. |
| Apakah jadwal APAR, impor, dan hitungan laporan benar? | Sebagian | Uji nilai batas, buku kerja di memori, penelusuran formulir, pemrosesan dan ekspor. |
| Apakah dashboard dan tabel teruji pada beban produksi? | Belum | Agregasi, filter, paginasi, dan pengambilan data diperiksa dari sumber. Volume produksi tidak tersedia. |

| Pemeriksaan yang dijalankan | Hasil |
| --- | --- |
| `npm run lint` | Lulus |
| `node_modules/.bin/tsc --noEmit --incremental false` | Lulus |
| `node_modules/.bin/prisma validate` | Lulus |
| `node_modules/.bin/prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script` | Menghasilkan 28 perintah pembuatan tabel, tanpa menulis ke database |
| `node --import tsx --test --test-isolation=none tests/*.test.ts` | 12/12 lulus, terdiri dari 5 APAR, 3 tabel dan label, 2 impor, 2 laporan |
| `prisma generate` dan `npm run build` pada salinan sementara tanpa `.env` proyek | Lulus setelah akses unduhan Google Fonts tersedia. Percobaan tanpa jaringan gagal mengambil Plus Jakarta Sans. Ada peringatan pemilihan akar proyek karena salinan memuat lockfile kedua. |

### REA-01 · Pemeriksaan paket Next.js untuk GACA-013

REA menganalisis struktur dua berkas JavaScript terpasang di `node_modules/next/dist/server/app-render`. Keduanya berhasil diurai, 229 berkas lain di direktori itu tidak dipilih. Pembacaan langsung `app-render.js:35,1502` menelusuri pemanggilan `handleAction`, lalu `action-handler.js:565–575` menunjukkan batas bawaan dan pemeriksaan jumlah byte. Ini bukti statis, tanpa pengamatan lalu lintas produksi.

- ID bukti induk REA `ev_0ce300f68fd5e35ffbafd650c43309a7f27d4cb901b267fc6be374ed95586e15`
- ID ringkasan `ev_9823214d27fb8c667eb9bb97c3ed3b1fba1cf0592cc23eb37b62d9aeb7c9e8c2`
- SHA-256 inventaris paket `1b5f60cf3971746a62e5b4de0b6005caa0a2671999f57321550b5a5fb0684089`. ID mencatat asal analisis sesi ini. Tidak ada bundel bukti terpisah.

### Pemeriksaan lokal yang bisa diulang

Jalankan dari akar proyek setelah dependensi dan Prisma Client tersedia. Skrip hanya memanggil fungsi lokal. Saat audit, kelima pemeriksaan menghasilkan `PERLU FIX` dan skrip keluar dengan kode 1. Setelah semua kasus di bawah lulus, kode keluar menjadi 0. Tetap jalankan uji penerimaan pada tugas terkait.

```bash
node -r tsx/cjs - <<'JS'
const { userSchema } = require("./src/features/users/schemas")
const { assetDefaults, assetFormSchema } = require("./src/features/assets/schemas")
const { inspectionSchema, keys } = require("./src/features/apar/model")
const { reportData } = require("./src/features/reports/report")
const { getPublicAssetQrUrl } = require("./src/lib/utils/get-app-url")
function check(id, pass) {
  console.log(id, pass ? "LOLOS" : "PERLU FIX")
  if (!pass) process.exitCode = 1
}
const allNA = Object.fromEntries(keys.map(k => [k, "Tidak Berlaku"]))
check("GACA-005", !inspectionSchema.safeParse({
  ...allNA, assetId: "uji", date: "2025-01-31", signature: [[[0,1],[8,9]]]
}).success)
const edit = userSchema.safeParse({
  name: "Staf", email: "staf@example.org", password: "", role: "USER", status: "ACTIVE"
})
check("GACA-010", edit.success && userSchema.safeParse(edit.data).success)
const asset = { ...assetDefaults, name: "Meja", categoryId: "a", typeId: "b", currentBranchId: "c" }
const invalid = [{currency: "12!", purchasePrice: "100"}, {purchaseDate: "2026-02-30"},
  {purchasePrice: "19.999"}, {warrantyStartDate: "2026-02-02", warrantyEndDate: "2026-02-01"}]
check("GACA-011", assetFormSchema.safeParse(asset).success &&
  invalid.every(v => !assetFormSchema.safeParse({...asset, ...v}).success))
delete process.env.APP_URL
process.env.NEXTAUTH_URL = "https://auth.example.org"
process.env.NEXT_PUBLIC_APP_URL = "https://public.example.org"
check("GACA-014", getPublicAssetQrUrl("uji") === "https://public.example.org/public/assets/uji")
const row = {price: "999999999999.99", currency: "IDR", status: "A", condition: "B"}
const cents = reportData(Array(100).fill(row), {}).totals.IDR
check("GACA-017", String(cents) === "9999999999999900")
JS
```

**Batas daftar** — Sesuai batas 20 temuan pada Ponytail Audit, empat catatan lebih kecil tidak dijabarkan sebagai tugas. Catatan itu menyangkut kolom terakhir masuk, halaman terakhir setelah arsip, pemuatan awal tabel berulang, dan pilihan lokasi APAR bernama sama.

**Verdict audit awal** — Prioritaskan GACA-001 hingga GACA-004. Jalankan uji transaksi dan inspeksi sebelum membuka perubahan data untuk banyak pengguna.

**Lean** — Potensi pengurangan 164 baris dan 0 dependensi pada GACA-020.

**Not checked** — Tidak ada migrasi, seed, atau penulisan ke database aktif. Login lintas browser, perangkat kamera, akses file produksi, pencetakan fisik, beban serentak nyata, dan kontrol proksi belum diuji. CSS, aset visual, kode hasil generator, seluruh isi lockfile, model tanpa rute aktif, serta setiap baris SQL historis tidak ditinjau satu per satu.
