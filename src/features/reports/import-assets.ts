import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Prisma, type UserRole } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";
import { hasPermission } from "@/features/auth/permissions";
import { retryAssetCode } from "@/features/assets/save-asset";
import { assetDefaults, assetFormSchema } from "@/features/assets/schemas";
import { getActionErrorMessage } from "@/features/master-data/shared/utils";
import {
  columns,
  keys,
  limit,
  masterCodes,
  differences,
  type BatchOptions,
  type ImportRow,
} from "./excel";
import {
  loadCatalog,
  resolveMasters,
  saveMasters,
  RowError,
  suppliedCodes,
  type Kind,
} from "./masters";
import {
  form,
  include,
  version,
  valuesOf,
  persist,
  type Values,
  type RecordData,
  type Result,
  type Change,
} from "./batch-store";

const batch = z
  .array(
    z.object({
      line: z.number().int().positive(),
      target: z.string().max(1500).optional(),
      skip: z.boolean().optional(),
      problem: z.string().max(191).optional(),
      values: z.partialRecord(z.enum(keys), z.string().trim().optional()),
    }),
  )
  .min(1)
  .max(limit)
  .refine((rows) => new Set(rows.map((r) => r.line)).size === rows.length);
const settings = z.object({
  mode: z.enum(["create", "update", "auto", "table"]),
  fileName: z.string().trim().min(1).max(191),
  reason: z.string().trim().max(191).default(""),
  allowMove: z.boolean().default(false),
  allowMasters: z.boolean().default(false),
  confirm: z.boolean().default(false),
});
type Actor = { id: string; role: UserRole };
const upper = (value: string) => value.toUpperCase();
async function serialIndex(
  tx: Prisma.TransactionClient,
  requested: string[],
  assets: { id: string; serialNumber: string | null }[],
) {
  const stored = assets.flatMap((a) =>
    a.serialNumber ? [a.serialNumber] : [],
  );
  const values = [...new Set([...requested, ...stored])];
  let key = upper;
  // Unicode equivalents such as A and Ａ must follow the unique index.
  if (values.some((value) => /[^ -~]/.test(value))) {
    const inputs = values.map(
      (value) => Prisma.sql`SELECT CONVERT(${value} USING utf8mb4) AS sn`,
    );
    const groups = await tx.$queryRaw<{ sn: string; groupId: bigint }[]>`
      SELECT sn, DENSE_RANK() OVER (ORDER BY sn COLLATE utf8mb4_unicode_ci) AS groupId
      FROM (${Prisma.join(inputs, " UNION ALL ")}) AS serials`;
    const keys = new Map(groups.map((row) => [row.sn, String(row.groupId)]));
    key = (value) => keys.get(value)!;
  }
  const owners = new Map<string, string>();
  for (const asset of assets)
    if (asset.serialNumber) owners.set(key(asset.serialNumber), asset.id);
  return { serialKey: key, serials: owners };
}

const finance = new Set([
  "purchaseDate",
  "purchasePrice",
  "depreciationRate",
  "currency",
  "invoiceNumber",
  "supplierName",
  "purchaseNotes",
  "quantity",
]);
const transaction = {
  isolationLevel: "Serializable",
  timeout: 120000,
} as const;

function masterInput(v: Values, before: Values) {
  const merged = { ...v };
  for (const kind of Object.keys(masterCodes) as Kind[]) {
    const code = masterCodes[kind];
    if (v[kind] && v[kind] !== before[kind] && v[code] === before[code])
      delete merged[code];
    if (v[code] && v[code] !== before[code] && v[kind] === before[kind])
      delete merged[kind];
    if (!v[kind] && !v[code] && ["branch", "category", "type"].includes(kind)) {
      merged[kind] = before[kind];
      merged[code] = before[code];
    }
  }
  const branchChanged =
    (!!merged.branch && merged.branch !== before.branch) ||
    (!!merged.branchCode && merged.branchCode !== before.branchCode);
  if (branchChanged)
    for (const kind of ["department", "location", "pic"] as const) {
      const code = masterCodes[kind];
      if (v[kind] === before[kind] && v[code] === before[code]) {
        delete merged[kind];
        delete merged[code];
      }
    }
  if (
    before.category &&
    ((!!merged.category && merged.category !== before.category) ||
      (!!merged.categoryCode &&
        upper(merged.categoryCode) !== upper(before.categoryCode ?? ""))) &&
    !v.type &&
    !v.typeCode
  )
    throw new RowError("Isi kode tipe yang sesuai dengan kategori baru.");
  return merged;
}

function errorMessage(error: unknown) {
  if (error instanceof RowError) return error.message;
  if (error instanceof z.ZodError)
    return error.issues
      .map((i) => i.path.join(".") + " " + i.message)
      .join(", ");
  return getActionErrorMessage(error);
}

export async function processRows(
  input: ImportRow[],
  options: BatchOptions,
  user: Actor,
) {
  const opts = settings.parse(options);
  const { mode, confirm, reason } = opts;
  const can = (permission: Parameters<typeof hasPermission>[1]) =>
    hasPermission(user.role, permission);
  if (
    mode === "table"
      ? !can("assets_update_table")
      : (mode !== "update" && !can("assets_import")) ||
        (mode !== "create" && !can("assets_update_excel"))
  )
    throw new Error("FORBIDDEN");
  const rows = batch.parse(input).map((row) => ({
    ...row,
    values: Object.fromEntries(
      Object.entries(row.values).filter(([, v]) => !!v),
    ) as Values,
  }));
  const selected = rows.filter((r) => !r.skip && !r.problem);

  const requested = [
    ...new Set(selected.flatMap((r) => r.values.serialNumber ?? [])),
  ];
  const creating = confirm && selected.some((r) => !r.values.assetCode);
  async function run(tx: Prisma.TransactionClient) {
    const [catalog, existing] = await Promise.all([
      loadCatalog(tx),
      tx.asset.findMany({
        where: {
          OR: [
            {
              assetCode: {
                in: selected.flatMap((r) => r.values.assetCode ?? []),
              },
            },
            {
              serialNumber: {
                in: requested,
              },
            },
          ],
        },
        include,
      }),
    ]);
    const assets = new Map(existing.map((a) => [upper(a.assetCode), a]));
    const lookup = suppliedCodes(
      selected.map((row) => {
        const old = row.values.assetCode
          ? assets.get(upper(row.values.assetCode))
          : undefined;
        if (!old) return row;
        const values = { ...row.values };
        const before = valuesOf(form(old), catalog, old.assetCode);
        for (const k of Object.keys(masterCodes) as Kind[]) {
          const code = masterCodes[k];
          if (values[k] !== before[k] && values[code] === before[code])
            delete values[code];
        }
        return { ...row, values };
      }),
    );
    const { serials, serialKey } = await serialIndex(tx, requested, existing);
    const seen = new Set<string>();
    const changes: Change[] = [];
    const records: RecordData[] = [];
    const additions: ReturnType<typeof resolveMasters>["additions"] = [];
    const newMasters = new Map<string, string>();
    const year = new Date().getFullYear();
    const running = new Map<string, number>();
    if (creating) {
      const last = await tx.$queryRaw<{ prefix: string; lastCode: string }[]>`
      SELECT LEFT(assetCode,CHAR_LENGTH(assetCode)-5) AS prefix, MAX(assetCode) AS lastCode
      FROM Asset WHERE assetCode LIKE ${"%-" + year + "-____"} GROUP BY prefix`;
      for (const item of last)
        running.set(upper(item.prefix), Number(item.lastCode.slice(-4)) || 0);
    }
    for (const { line, values: v, target, skip, problem } of rows) {
      const result: Result = {
        line,
        state: "Valid",
        assetCode: v.assetCode,
        message: "",
      };
      records.push({ result, values: v });
      try {
        if (problem) throw new RowError(problem);
        if (skip) {
          result.state = "Dilewati";
          result.message = "Tidak dipilih";
          continue;
        }
        for (const k of keys)
          if ((v[k]?.length ?? 0) > 191)
            throw new RowError(columns[k] + " maksimal 191 karakter.");
        const code = v.assetCode && upper(v.assetCode);
        if (mode === "create" && code)
          throw new RowError("Kosongkan kode untuk aset baru.");
        if (!code && (mode === "update" || mode === "table"))
          throw new RowError("Kode aset wajib diisi.");
        const old = code ? assets.get(code) : undefined;
        if (code && !old) throw new RowError("Kode aset tidak ditemukan.");
        if (code && seen.has(code))
          throw new RowError("Kode aset berulang dalam batch.");
        if (old) result.target = version(old);
        if ((confirm || target) && result.target !== target)
          throw new RowError("Data berubah sejak pratinjau. Muat ulang.");
        const prior = old && form(old);
        const before = prior ? valuesOf(prior, catalog, old?.assetCode) : {};
        result.before = before;
        const serial = v.serialNumber && serialKey(v.serialNumber);
        if (serial && serials.has(serial) && serials.get(serial) !== old?.id)
          throw new RowError("Nomor seri sudah digunakan.");
        if (
          prior?.purchasePrice &&
          v.currency &&
          upper(v.currency) !== prior.currency &&
          !v.purchasePrice
        )
          throw new RowError("Isi harga saat mengubah mata uang.");
        if (
          v.status?.toUpperCase() === "IN_TRANSFER" &&
          old?.status !== "IN_TRANSFER"
        )
          throw new RowError("Status tidak tersedia.");
        const master = resolveMasters(catalog, masterInput(v, before), lookup);
        const { ids } = master;
        if (old?.aparDetail && ids.categoryId !== old.categoryId)
          throw new Error("REGISTERED_APAR");
        const move = !!old && old.currentBranchId !== ids.currentBranchId;
        const data = assetFormSchema.parse({
          ...assetDefaults,
          ...prior,
          purchaseDate: before.purchaseDate,
          warrantyStartDate: before.warrantyStartDate,
          warrantyEndDate: before.warrantyEndDate,
          ...v,
          ...ids,
          currentDepartmentId:
            ids.currentDepartmentId ??
            (move ? null : prior?.currentDepartmentId),
          currentLocationId:
            ids.currentLocationId ?? (move ? null : prior?.currentLocationId),
          currentPicEmployeeId:
            ids.currentPicEmployeeId ??
            (move ? null : prior?.currentPicEmployeeId),
          status: v.status?.toUpperCase() ?? prior?.status,
          condition: v.condition?.toUpperCase() ?? prior?.condition,
        });
        for (const key of [
          "purchaseDate",
          "warrantyStartDate",
          "warrantyEndDate",
        ] as const) {
          if (prior?.[key] && data[key] === before[key]) data[key] = prior[key];
        }
        if (data.purchasePrice)
          data.purchasePrice = new Prisma.Decimal(
            data.purchasePrice,
          ).toString();
        if (data.depreciationRate)
          data.depreciationRate = new Prisma.Decimal(
            data.depreciationRate,
          ).toString();
        const after = valuesOf(data, catalog, old?.assetCode);
        for (const { kind, entry } of master.additions) {
          after[kind] = entry.name;
          after[masterCodes[kind]] = entry.code!;
        }
        const diff = differences(before, after);
        if (!diff.length) {
          result.state = "Dilewati";
          result.message = "Tidak ada perubahan";
          continue;
        }
        const financial = diff.some(
          (k) =>
            finance.has(k) && (old || k !== "quantity" || data.quantity !== 1),
        );
        if (financial && !can("assets_update_finance"))
          throw new Error("FORBIDDEN");
        if (confirm && (financial || move) && !reason)
          throw new RowError("Alasan perubahan wajib diisi.");
        if (confirm && move && !opts.allowMove)
          throw new RowError("Konfirmasi perpindahan cabang diperlukan.");
        if (
          master.additions.length &&
          (!can("master_data_manage") || (confirm && !opts.allowMasters))
        )
          throw new RowError(
            "Konfirmasi pembuatan master atau cocokkan dengan data yang tersedia.",
          );
        let assetCode = old?.assetCode;
        if (!old && confirm) {
          const prefix = [
            master.codes.branchCode,
            master.codes.categoryCode,
            master.codes.typeCode,
            year,
          ].join("-");
          const n = (running.get(upper(prefix)) ?? 0) + 1;
          if (n > 9999) throw new Error("INVALID_ASSET_CODE_SOURCE");
          running.set(upper(prefix), n);
          assetCode = prefix + "-" + String(n).padStart(4, "0");
          after.assetCode = assetCode;
        }
        master.remember();
        additions.push(...master.additions);
        for (const { entry, kind } of master.additions)
          newMasters.set(entry.id, columns[kind] + " " + entry.name);
        const masters = Object.values(ids)
          .map((id) => id && newMasters.get(id))
          .filter(Boolean)
          .join(", ");
        if (code) seen.add(code);
        const id = old?.id ?? randomUUID();
        if (serial) serials.set(serial, id);
        Object.assign(result, {
          after,
          move,
          financial,
          assetCode,
          masters,
          message: old ? "Perbarui aset" : "Aset baru",
        });
        changes.push({ id, old, data, result });
      } catch (e) {
        result.state = "Gagal";
        result.message = errorMessage(e);
      }
    }
    let batchId: string | undefined;
    if (confirm) {
      await saveMasters(tx, additions, user.id);
      batchId = await persist(
        tx,
        changes,
        records,
        user.id,
        "assets:" + mode,
        opts.fileName,
        reason,
      );
    }
    return { batchId, results: records.map((r) => r.result) };
  }
  if (!confirm) return run(db);
  const commit = () => db.$transaction(run, transaction);
  return creating ? retryAssetCode(commit) : commit();
}

export async function rollbackBatch(
  batchId: string,
  reason: string,
  user: Actor,
) {
  if (!hasPermission(user.role, "assets_rollback"))
    throw new Error("FORBIDDEN");
  const note = z.string().trim().min(1).max(191).parse(reason);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM ImportBatch WHERE id=${batchId} FOR UPDATE`;
    const original = await tx.importBatch.findUniqueOrThrow({
      where: { id: batchId },
      include: {
        rows: { where: { status: "SUCCESS" }, orderBy: { rowNumber: "asc" } },
      },
    });
    if (
      ![
        "assets:create",
        "assets:auto",
        "assets:update",
        "assets:table",
      ].includes(original.moduleName) ||
      !original.rows.length ||
      Date.now() - original.createdAt.getTime() >= 30 * 86400000 ||
      (await tx.importBatch.findFirst({
        where: { moduleName: "assets:rollback", fileName: original.id },
      }))
    )
      throw new RowError(
        "Batch sudah dibatalkan, kosong, atau melewati 30 hari.",
      );
    const items = original.rows.map((row) => row.rawData as RecordData);
    const catalog = await loadCatalog(tx);
    const requested = [
      ...new Set(items.flatMap((r) => r.original?.serialNumber ?? [])),
    ];
    const current = await tx.asset.findMany({
      where: {
        OR: [
          { assetCode: { in: items.map((r) => r.result.assetCode!) } },
          {
            serialNumber: {
              in: requested,
            },
          },
        ],
      },
      include,
    });
    const byCode = new Map(current.map((a) => [a.assetCode, a]));
    const { serials, serialKey } = await serialIndex(tx, requested, current);
    const changes: Change[] = [];
    const records: RecordData[] = [];
    for (const item of items) {
      const { assetCode, line } = item.result;
      const old = byCode.get(assetCode!);
      const result: Result = {
        assetCode,
        line,
        state: "Dilewati",
        message: "Aset berubah atau tidak ditemukan.",
      };
      records.push({ result });
      if (!old || version(old) !== item.version) continue;
      if (
        item.result.financial &&
        !hasPermission(user.role, "assets_update_finance")
      )
        throw new Error("FORBIDDEN");
      const before = valuesOf(form(old), catalog, assetCode);
      const data = item.original ?? {
        ...form(old),
        status: "ARCHIVED" as const,
      };
      const serial = data.serialNumber && serialKey(data.serialNumber);
      if (serial && serials.has(serial) && serials.get(serial) !== old.id) {
        result.message = "Nomor seri lama sudah dipakai.";
        continue;
      }
      const after = valuesOf(data, catalog, assetCode);
      if (item.original) {
        const ids = {
          branch: data.currentBranchId,
          category: data.categoryId,
          type: data.typeId,
          location: data.currentLocationId,
          department: data.currentDepartmentId,
          pic: data.currentPicEmployeeId,
        };
        if (
          (Object.keys(ids) as Kind[]).some(
            (k) =>
              ids[k] &&
              !catalog[k].some(
                (e) =>
                  e.id === ids[k] &&
                  e.isActive &&
                  e.parent ===
                    (k === "type"
                      ? ids.category
                      : ["location", "department", "pic"].includes(k)
                        ? ids.branch
                        : undefined),
              ),
          )
        ) {
          result.message = "Master lama tidak tersedia atau induknya berubah.";
          continue;
        }
      }
      Object.assign(result, {
        before,
        after,
        move: old.currentBranchId !== data.currentBranchId,
        message: item.original ? "Dikembalikan" : "Diarsipkan",
      });
      changes.push({ id: old.id, old, data, result });
    }
    const id = await persist(
      tx,
      changes,
      records,
      user.id,
      "assets:rollback",
      original.id,
      note,
    );
    return { batchId: id, results: records.map((r) => r.result) };
  }, transaction);
}
