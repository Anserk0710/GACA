import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";

test(
  "GACA-018 batas akun atomik, sumber tepercaya dan pemulihan",
  {
    skip: !process.env.BATCH_TEST_URL,
  },
  async (t) => {
    const url = new URL(process.env.BATCH_TEST_URL!);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.pathname, "/gaca_batch_test");
    const env = process.env;
    process.env = {
      ...env,
      DATABASE_URL: url.href,
      TRUST_LOGIN_PROXY: "false",
    };
    const { db } = await import("../src/lib/prisma/db");
    const { allowLoginAccount, allowLoginSource } =
      await import("../src/lib/security/login-limit");
    const account = crypto.randomUUID();
    const other = crypto.randomUUID();
    const where = {
      bucket: {
        in: [
          "ip:shared",
          "ip:192.0.2.2",
          ...[account, other].map(
            (id) => "user:" + createHash("sha256").update(id).digest("hex"),
          ),
        ],
      },
    };
    t.after(async () => {
      process.env = env;
      await db.loginLimit.deleteMany({ where });
      await db.$disconnect();
    });
    await db.loginLimit.deleteMany({ where });
    const results = await Promise.all(
      Array.from({ length: 8 }, () => allowLoginAccount(account)),
    );
    assert.equal(results.filter(Boolean).length, 5);
    assert.equal(await allowLoginAccount(other), true);
    const headers = new Headers({ "x-real-ip": "192.0.2.1" });
    assert.equal(await allowLoginSource(headers), true);
    await db.loginLimit.updateMany({
      where: { bucket: "ip:shared" },
      data: { attempts: 59 },
    });
    assert.equal(await allowLoginSource(headers), true);
    headers.set("x-real-ip", "192.0.2.2");
    assert.equal(await allowLoginSource(headers), false);
    process.env.TRUST_LOGIN_PROXY = "true";
    assert.equal(await allowLoginSource(headers), true);
    headers.set("x-real-ip", "invalid");
    assert.equal(await allowLoginSource(headers), false);
    await db.loginLimit.updateMany({ where, data: { expiresAt: new Date(0) } });
    assert.equal(await allowLoginAccount(account), true);
    assert.equal(await allowLoginSource(headers), true);
  },
);
