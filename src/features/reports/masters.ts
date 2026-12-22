import { getRequestContext } from "@/features/audit/create-audit-log";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";

import { uppercaseCodeSchema } from "@/features/master-data/shared/schemas";
import { masterCodes as codeFields, columns, type ImportRow } from "./excel";

export class RowError extends Error {}
export type Kind =
  | "branch"
  | "category"
  | "type"
  | "department"
  | "location"
  | "pic";
type Entry = {
  id: string;
  name: string;
  isActive: boolean;
  code: string | null;
  parent?: string;
};
export type Catalog = Record<Kind, Entry[]>;
const common = { id: true, name: true, isActive: true };
export async function loadCatalog(
  client: Prisma.TransactionClient = db,
): Promise<Catalog> {
  const [branches, categories, types, departments, locations, people] =
    await Promise.all([
      client.branch.findMany({ select: { ...common, branchCode: true } }),
      client.assetCategory.findMany({
        select: { ...common, categoryCode: true },
      }),
      client.assetType.findMany({
        select: { ...common, typeCode: true, categoryId: true },
      }),
      client.department.findMany({
        select: { ...common, departmentCode: true, branchId: true },
      }),
      client.location.findMany({
        select: { ...common, locationCode: true, branchId: true },
      }),
      client.employee.findMany({
        select: { ...common, employeeNumber: true, branchId: true },
      }),
    ]);
  return {
    branch: branches.map((b) => ({ ...b, code: b.branchCode })),
    category: categories.map((c) => ({ ...c, code: c.categoryCode })),
    type: types.map((t) => ({ ...t, code: t.typeCode, parent: t.categoryId })),
    department: departments.map((d) => ({
      ...d,
      code: d.departmentCode,
      parent: d.branchId,
    })),
    location: locations.map((l) => ({
      ...l,
      code: l.locationCode,
      parent: l.branchId,
    })),
    pic: people.map((p) => ({
      ...p,
      code: p.employeeNumber,
      parent: p.branchId,
    })),
  };
}

function nextCode(name: string, max: number, used: Set<string>) {
  const base = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, max)
    .padEnd(2, "0");
  let code = base;
  for (let i = 1; used.has(code); i++) {
    const suffix = String(i);
    if (suffix.length > max)
      throw new RowError("Kode otomatis habis. Isi kode manual.");
    code = base.slice(0, max - suffix.length) + suffix;
  }
  return code;
}

export function suppliedCodes(rows: ImportRow[]) {
  const codes = new Map<string, Set<string>>();
  const scope = (v: ImportRow["values"], kind: Kind) => {
    const parent =
      kind === "type"
        ? (v.category ?? v.categoryCode)
        : kind === "branch" || kind === "category"
          ? ""
          : (v.branch ?? v.branchCode);
    return JSON.stringify([kind, parent, v[kind]]).toUpperCase();
  };
  for (const { values: v } of rows) {
    for (const kind of Object.keys(codeFields) as Kind[]) {
      const code = v[codeFields[kind]];
      if (!v[kind] || !code) continue;
      const key = scope(v, kind);
      if (!codes.has(key)) codes.set(key, new Set());
      codes.get(key)!.add(code.toUpperCase());
    }
  }
  return (v: ImportRow["values"], kind: Kind) => {
    const candidates = codes.get(scope(v, kind));
    if (!candidates) return;
    if (candidates.size > 1)
      throw new RowError(
        columns[kind] +
          " memiliki beberapa kode di file. Isi kode yang sesuai.",
      );
    return [...candidates][0];
  };
}

export function resolveMasters(
  catalog: Catalog,
  v: ImportRow["values"],
  lookup: ReturnType<typeof suppliedCodes>,
) {
  const codes: ImportRow["values"] = {};
  const additions: { kind: Kind; entry: Entry }[] = [];
  function resolve(
    kind: Kind,
    input: string | undefined,
    max: number,
    parent?: string,
  ) {
    const label = columns[kind];
    const scoped = catalog[kind].filter((item) => item.parent === parent);
    const pool = kind === "pic" ? catalog.pic : scoped;
    const provided = input?.toUpperCase() ?? lookup(v, kind);
    if (provided && kind !== "pic")
      uppercaseCodeSchema("Kode " + label, 2, max).parse(provided);
    const name =
      v[kind] ??
      (provided &&
        scoped.find((e) => e.code?.toUpperCase() === provided)?.name);
    if (!name && kind !== "location" && kind !== "pic") {
      const field = columns[codeFields[kind]];
      if (!provided) throw new RowError(field + " wajib diisi.");
      const scope =
        kind === "type"
          ? " di kategori ini"
          : kind === "department"
            ? " di cabang ini"
            : "";
      throw new RowError(field + " tidak ditemukan" + scope + ".");
    }
    if (!name || name.length < 2)
      throw new RowError(label + " wajib diisi, minimal 2 karakter.");
    const byName = scoped.filter(
      (item) => item.name.trim().toUpperCase() === name.toUpperCase(),
    );
    const match = provided
      ? pool.find((item) => item.code?.toUpperCase() === provided)
      : byName[0];
    if (!provided && byName.length > 1)
      throw new RowError(label + " ambigu. Isi kode atau nomor karyawan.");
    if (match) {
      if (!match.isActive || !byName.includes(match))
        throw new RowError(
          label + " tidak aktif atau kode, nama, dan induknya tidak cocok.",
        );
      if (match.code) codes[codeFields[kind]] = match.code;
      return match.id;
    }
    if (byName.length && kind !== "pic")
      throw new RowError(label + " sudah ada dengan kode berbeda.");
    const code =
      provided ||
      nextCode(
        name,
        max,
        new Set(pool.map((item) => item.code?.toUpperCase() ?? "")),
      );
    codes[codeFields[kind]] = code;
    const id = randomUUID();
    const entry = { id, name, code, parent, isActive: true };
    additions.push({ kind, entry });
    return id;
  }
  const currentBranchId = resolve("branch", v.branchCode, 5);
  const categoryId = resolve("category", v.categoryCode, 5);
  const ids = {
    currentBranchId,
    categoryId,
    typeId: resolve("type", v.typeCode, 8, categoryId),
    currentDepartmentId:
      v.department || v.departmentCode
        ? resolve("department", v.departmentCode, 10, currentBranchId)
        : undefined,
    currentLocationId:
      v.location || v.locationCode
        ? resolve("location", v.locationCode, 10, currentBranchId)
        : undefined,
    currentPicEmployeeId:
      v.pic || v.employeeNumber
        ? resolve("pic", v.employeeNumber, 10, currentBranchId)
        : undefined,
  };
  return {
    ids,
    codes,
    remember() {
      for (const { kind, entry } of additions) catalog[kind].push(entry);
    },
    additions,
  };
}

export async function saveMasters(
  tx: Prisma.TransactionClient,
  additions: ReturnType<typeof resolveMasters>["additions"],
  userId: string,
) {
  if (!additions.length) return;
  const entries = (kind: Kind) =>
    additions.filter((a) => a.kind === kind).map((a) => a.entry);
  await tx.branch.createMany({
    data: entries("branch").map(({ id, name, code }) => ({
      id,
      name,
      branchCode: code!,
    })),
  });
  await tx.assetCategory.createMany({
    data: entries("category").map(({ id, name, code }) => ({
      id,
      name,
      categoryCode: code!,
    })),
  });
  await tx.assetType.createMany({
    data: entries("type").map(({ id, name, code, parent }) => ({
      id,
      name,
      typeCode: code!,
      categoryId: parent!,
    })),
  });
  await tx.location.createMany({
    data: entries("location").map(({ id, name, code, parent }) => ({
      id,
      name,
      locationCode: code!,
      branchId: parent!,
    })),
  });
  await tx.department.createMany({
    data: entries("department").map(({ id, name, code, parent }) => ({
      id,
      name,
      departmentCode: code!,
      branchId: parent!,
    })),
  });
  await tx.employee.createMany({
    data: entries("pic").map(({ id, name, code, parent }) => ({
      id,
      name,
      employeeNumber: code!,
      branchId: parent!,
    })),
  });
  const tables = {
    branch: "branches",
    category: "asset_categories",
    type: "asset_types",
    location: "locations",
    department: "departments",
    pic: "employees",
  };
  const context = await getRequestContext();
  await tx.auditLog.createMany({
    data: additions.map(({ kind, entry }) => ({
      ...context,
      userId,
      action: "CREATE",
      tableName: tables[kind],
      recordId: entry.id,
      newValue: entry,
    })),
  });
}
