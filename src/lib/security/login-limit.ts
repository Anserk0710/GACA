import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { db } from "../prisma/db";

async function take(bucket: string, limit: number) {
  // A single conditional update reserves a slot before bcrypt, across workers.
  await db.$executeRaw`
    INSERT INTO LoginLimit (bucket, attempts, expiresAt)
    VALUES (${bucket}, 0, UTC_TIMESTAMP(3) + INTERVAL 1 MINUTE)
    ON DUPLICATE KEY UPDATE
      attempts = IF(expiresAt <= UTC_TIMESTAMP(3), 0, attempts),
      expiresAt = IF(expiresAt <= UTC_TIMESTAMP(3), UTC_TIMESTAMP(3) + INTERVAL 1 MINUTE, expiresAt)`;
  const reserved = await db.$executeRaw`
    UPDATE LoginLimit SET attempts = attempts + 1
    WHERE bucket = ${bucket} AND attempts < ${limit} AND expiresAt > UTC_TIMESTAMP(3)`;
  return reserved === 1;
}

export async function allowLoginSource(headers: Headers) {
  const ip =
    process.env.TRUST_LOGIN_PROXY === "true" && headers.get("x-real-ip");
  const source = ip && isIP(ip) ? ip : "shared";
  await db.$executeRaw`DELETE FROM LoginLimit WHERE expiresAt <= UTC_TIMESTAMP(3) LIMIT 100`;
  return take("ip:" + source, 60);
}

export function allowLoginAccount(id: string) {
  return take("user:" + createHash("sha256").update(id).digest("hex"), 5);
}
