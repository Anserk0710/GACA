#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

for cmd in npm zip; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: perintah '$cmd' tidak ditemukan. Install terlebih dahulu." >&2
    exit 1
  fi
done

echo "==> Generate Prisma Client..."
npm run prisma:generate

echo "==> Membersihkan hasil build sebelumnya..."
rm -rf .next/standalone dist/release-stage dist/gaca-release.zip

echo "==> Menjalankan build Next.js (standalone)..."
npm run build

if [ ! -f .next/standalone/server.js ]; then
  echo "Error: .next/standalone/server.js tidak ditemukan. Pastikan output: \"standalone\" aktif di next.config.ts." >&2
  exit 1
fi

echo "==> Menyiapkan paket rilis..."
mkdir -p dist/release-stage
cp -a .next/standalone/. dist/release-stage/

# Pastikan file sensitif/lokal tidak ikut terbawa ke paket rilis
rm -rf dist/release-stage/.env dist/release-stage/.env.* dist/release-stage/storage

# Salin aset statis Next.js dan folder public (tanpa uploads)
mkdir -p dist/release-stage/.next
cp -a .next/static dist/release-stage/.next/static
cp -a public dist/release-stage/public
rm -rf dist/release-stage/public/uploads

# Entry point kompatibel dengan Startup file Setup Node.js App di cPanel
printf 'require("./server.js");\n' > dist/release-stage/app.js

echo "==> Membuat arsip dist/gaca-release.zip..."
mkdir -p dist
(cd dist/release-stage && zip -qr ../gaca-release.zip .)

echo "==> Membersihkan folder sementara..."
rm -rf dist/release-stage

echo "==> Selesai! Paket rilis siap diupload:"
ls -lh dist/gaca-release.zip
