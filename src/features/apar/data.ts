import type { Session } from "next-auth";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";
import { dateText, flags, signatureSchema, today } from "./model";

export function aparScope(user: Session["user"]): Prisma.AssetWhereInput {
  return {
    category: { categoryCode: "APR" },
    status: { notIn: ["ARCHIVED", "DISPOSED"] },
    ...(user.role === "PIC_ASSET"
      ? { currentPicEmployee: { userId: user.id, isActive: true } }
      : {}),
  };
}
const unitSelect = {
  id: true,
  assetCode: true,
  name: true,
  serialNumber: true,
  currentBranch: { select: { name: true } },
  currentLocation: { select: { name: true } },
  currentPicEmployee: { select: { name: true } },
  aparDetail: {
    select: {
      id: true,
      updatedAt: true,
      capacity: true,
      mediaType: true,
      placement: true,
      expiryDate: true,
      lastInspectionDate: true,
      nextInspectionDate: true,
      _count: {
        select: {
          inspections: { where: { result: "Tidak Baik", resolvedAt: null } },
        },
      },
    },
  },
} satisfies Prisma.AssetSelect;
function unitData(
  asset: Prisma.AssetGetPayload<{ select: typeof unitSelect }>,
  day: string,
) {
  const d = asset.aparDetail;
  const info = {
    id: asset.id,
    code: asset.assetCode,
    name: asset.name,
    serialNumber: asset.serialNumber ?? "",
    branch: asset.currentBranch.name,
    location: asset.currentLocation?.name ?? "",
    pic: asset.currentPicEmployee?.name ?? "",
    mediaType: d?.mediaType ?? "",
    capacity: d?.capacity ?? "",
    placement: d?.placement ?? "",
    expiry: dateText(d?.expiryDate),
    last: dateText(d?.lastInspectionDate),
    next: dateText(d?.nextInspectionDate),
    open: d?._count.inspections ?? 0,
    registered: !!d,
    updatedAt: d?.updatedAt.toISOString(),
    complete: !!(
      d?.mediaType &&
      d.capacity &&
      d.placement &&
      d.expiryDate &&
      d.nextInspectionDate
    ),
  };
  return { ...info, flags: flags(info, day) };
}
export type Unit = ReturnType<typeof unitData>;
export async function listUnits(user: Session["user"], day: string) {
  const assets = await db.asset.findMany({
    where: aparScope(user),
    select: unitSelect,
    orderBy: { assetCode: "asc" },
  });
  return assets.map((a) => unitData(a, day));
}
export async function getUnit(user: Session["user"], id: string, day: string) {
  const asset = await db.asset.findFirst({
    where: { id, ...aparScope(user) },
    select: unitSelect,
  });
  if (!asset) return null;
  const records = asset.aparDetail
    ? await db.aparInspection.findMany({
        where: { aparDetailId: asset.aparDetail.id },
        orderBy: [{ inspectionDate: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          inspectionDate: true,
          bodyCondition: true,
          hoseCondition: true,
          leverCondition: true,
          bracketCondition: true,
          inspectorName: true,
          inspectorUser: { select: { name: true } },
          signature: true,
          notes: true,
          result: true,
          resolution: true,
          resolvedAt: true,
        },
      })
    : [];
  return {
    unit: unitData(asset, day),
    history: records.map(
      ({
        signature,
        inspectionDate,
        inspectorName,
        inspectorUser,
        resolvedAt,
        ...row
      }) => ({
        ...row,
        date: dateText(inspectionDate),
        inspector: inspectorName ?? inspectorUser?.name ?? "—",
        resolved: resolvedAt ? today(resolvedAt) : "",
        signature: signatureSchema.safeParse(signature).data ?? null,
      }),
    ),
  };
}
export type UnitDetail = NonNullable<Awaited<ReturnType<typeof getUnit>>>;
