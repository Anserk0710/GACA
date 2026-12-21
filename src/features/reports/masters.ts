import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { uppercaseCodeSchema } from "@/features/master-data/shared/schemas";
import { columns, type ImportRow } from "./excel";

export class RowError extends Error {}
type Kind = "branch" | "category" | "type" | "department" | "location" | "pic";
type Entry = {
  id: string;
  name: string;
  isActive: boolean;
  code: string | null;
  parent?: string;
};
type Catalog = Record<Kind, Entry[]>;
const common = { id: true, name: true, isActive: true };
export async function loadCatalog(): Promise<Catalog> {
  const [branches, categories, types, departments, locations, people] =
    await Promise.all([
      db.branch.findMany({ select: { ...common, branchCode: true } }),
      db.assetCategory.findMany({ select: { ...common, categoryCode: true } }),
      db.assetType.findMany({
        select: { ...common, typeCode: true, categoryId: true },
      }),
      db.department.findMany({
        select: { ...common, departmentCode: true, branchId: true },
      }),
      db.location.findMany({
        select: { ...common, locationCode: true, branchId: true },
      }),
      db.employee.findMany({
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

const codeFields = {
  branch: "branchCode",
  category: "categoryCode",
  type: "typeCode",
  department: "departmentCode",
  location: "locationCode",
  pic: "employeeNumber",
} as const;
export function suppliedCodes(rows: ImportRow[]) {
  const codes = new Map<string, Set<string>>();
  const scope = (v: ImportRow["values"], kind: Kind) => {
    const parent =
      kind === "type"
        ? v.category
        : kind === "branch" || kind === "category"
          ? ""
          : v.branch;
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
  const additions: {
    kind: Kind;
    entry: Entry;
    create: (tx: Prisma.TransactionClient) => Promise<unknown>;
  }[] = [];
  function resolve(
    kind: Kind,
    input: string | undefined,
    max: number,
    parent?: string,
  ) {
    const name = v[kind];
    const label = columns[kind];
    if (!name || name.length < 2)
      throw new RowError(label + " wajib diisi, minimal 2 karakter.");
    const scoped = catalog[kind].filter((item) => item.parent === parent);
    const pool = kind === "pic" ? catalog.pic : scoped;
    const provided = input?.toUpperCase() ?? lookup(v, kind);
    if (provided && kind !== "pic")
      uppercaseCodeSchema("Kode " + label, 2, max).parse(provided);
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
    const data = { id, name };
    additions.push({
      kind,
      entry,
      create: (tx) => {
        switch (kind) {
          case "branch":
            return tx.branch.create({ data: { ...data, branchCode: code } });
          case "category":
            return tx.assetCategory.create({
              data: { ...data, categoryCode: code },
            });
          case "type":
            return tx.assetType.create({
              data: { ...data, typeCode: code, categoryId: parent! },
            });
          case "department":
            return tx.department.create({
              data: { ...data, departmentCode: code, branchId: parent! },
            });
          case "location":
            return tx.location.create({
              data: { ...data, locationCode: code, branchId: parent! },
            });
          case "pic":
            return tx.employee.create({
              data: { ...data, employeeNumber: code, branchId: parent! },
            });
        }
      },
    });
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
    description: additions
      .map(({ kind, entry }) => columns[kind] + " " + entry.code)
      .join(", "),
    remember() {
      for (const { kind, entry } of additions) catalog[kind].push(entry);
    },
    async save(tx: Prisma.TransactionClient, userId: string) {
      const tables = {
        branch: "branches",
        category: "asset_categories",
        type: "asset_types",
        location: "locations",
        department: "departments",
        pic: "employees",
      };
      for (const { kind, entry, create } of additions) {
        const record = await create(tx);
        await createAuditLog(
          {
            userId,
            action: "CREATE",
            tableName: tables[kind],
            recordId: entry.id,
            newValue: record,
          },
          tx,
        );
      }
    },
  };
}
