import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import { hasPermission } from "../src/features/auth/permissions";

test("GACA-001 sesi lama mengikuti perubahan peran dan status akun", async (t) => {
  const previous = process.env;
  const secret = crypto.randomUUID();
  process.env = {
    ...previous,
    DATABASE_URL: "mysql://test@127.0.0.1:1/test",
    AUTH_SECRET: secret,
    AUTH_URL: "http://localhost",
  };
  t.after(() => {
    process.env = previous;
  });
  const { db } = await import("../src/lib/prisma/db");
  const { handlers } = await import("../src/auth");
  let account: { role: string; status: string } | null = {
    role: "ADMIN_GA",
    status: "ACTIVE",
  };
  const original = db.user.findUnique;
  Object.assign(db.user, {
    findUnique: async ({ where }: { where: { id: string } }) =>
      where.id === "test" ? account : null,
  });
  t.after(() => {
    db.user.findUnique = original;
  });
  const salt = "authjs.session-token";
  const makeToken = (id: string) =>
    encode({ secret, salt, token: { id, role: "ADMIN_GA" } });
  const originalToken = await makeToken("test");
  async function session(jwt = originalToken) {
    const response = await handlers.GET(
      new NextRequest("http://localhost/api/auth/session", {
        headers: { cookie: `${salt}=${jwt}` },
      }),
    );
    assert.equal(response.status, 200);
    return response.json();
  }
  assert.equal((await session()).user.role, "ADMIN_GA");
  assert.equal(await session(await makeToken("")), null);
  account.role = "VIEWER";
  const viewer = await session();
  assert.equal(viewer.user.role, "VIEWER");
  assert.equal(hasPermission(viewer.user.role, "assets_manage"), false);
  for (const status of ["INACTIVE", "SUSPENDED"]) {
    account.status = status;
    assert.equal(await session(), null);
  }
  account = null;
  assert.equal(await session(), null);
});

test("GACA-010 edit pengguna menerima hasil validasi ulang tanpa sandi", async () => {
  const { userSchema } = await import("../src/features/users/schemas");
  const input = {
    name: "Staf",
    email: "staf@example.org",
    role: "USER",
    status: "ACTIVE",
    password: "",
  };
  const parsed = userSchema.parse(input);
  assert.equal(parsed.password, null);
  assert.deepEqual(userSchema.parse(parsed), parsed);
  assert.ok(!userSchema.safeParse({ ...input, password: "1234567" }).success);
  assert.equal(userSchema.parse({ ...input, password: "12345678" }).password, "12345678");
});
