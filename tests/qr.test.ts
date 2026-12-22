import assert from "node:assert/strict";
import test from "node:test";
import {
  getAssetQrLabelUrl,
  getPublicAssetQrUrl,
} from "../src/lib/utils/get-app-url";
import { extractAssetQrToken } from "../src/features/qr/utils";

test("GACA-014 label baru dan cetak ulang memakai host publik dan mempertahankan token", (t) => {
  const env = process.env;
  t.after(() => {
    process.env = env;
  });
  process.env = {
    ...env,
    NODE_ENV: "production",
    NEXTAUTH_URL: "https://auth.example.org",
  };
  for (const suffix of ["", "/"]) {
    process.env.NEXT_PUBLIC_APP_URL = "https://public.example.org" + suffix;
    assert.equal(
      getPublicAssetQrUrl("a_b"),
      "https://public.example.org/public/assets/a_b",
    );
    for (const path of ["/qr/scan/a_b", "/public/assets/a_b"]) {
      const old = "https://old.example.org" + path;
      const label = getAssetQrLabelUrl(old);
      assert.equal(label, "https://public.example.org" + path);
      assert.equal(extractAssetQrToken(label), extractAssetQrToken(old));
    }
  }
  for (const url of [
    "",
    "oops",
    "ftp://example.org",
    "https://u:p@example.org",
    "https://example.org/?q",
    "http://localhost:3000",
    "http://127.0.0.1",
  ]) {
    process.env.NEXT_PUBLIC_APP_URL = url;
    assert.throws(() => getPublicAssetQrUrl("token"), /QR_PUBLIC_URL_INVALID/);
  }
});
