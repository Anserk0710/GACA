import { existsSync } from "node:fs";
import type { NextConfig } from "next";

if (existsSync("public/uploads/assets")) {
  throw new Error(
    "Pindahkan public/uploads/assets ke penyimpanan privat sesuai README sebelum menjalankan GACA.",
  );
}

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
};

export default nextConfig;
