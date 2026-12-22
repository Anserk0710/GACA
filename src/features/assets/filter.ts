import type { Prisma } from "@/generated/prisma/client";
import type { AssetListQueryData } from "./schemas";

export function assetFilter(
  parsed: AssetListQueryData,
): Prisma.AssetWhereInput {
  const filters: Prisma.AssetWhereInput[] = [];

  if (parsed.branchId) {
    filters.push({ currentBranchId: parsed.branchId });
  }

  if (parsed.categoryId) {
    filters.push({ categoryId: parsed.categoryId });
  }

  if (parsed.typeId) {
    filters.push({ typeId: parsed.typeId });
  }

  if (parsed.status) {
    filters.push({ status: parsed.status });
  }

  if (parsed.condition) {
    filters.push({ condition: parsed.condition });
  }

  if (parsed.needsAttention) {
    filters.push({
      OR: [
        { status: { in: ["UNDER_MAINTENANCE", "BROKEN"] } },
        { condition: { in: ["NEED_REPAIR", "BROKEN"] } },
      ],
    });
  }

  if (parsed.search) {
    filters.push({
      OR: [
        { assetCode: { contains: parsed.search } },
        { name: { contains: parsed.search } },
        { brand: { contains: parsed.search } },
        { model: { contains: parsed.search } },
        { serialNumber: { contains: parsed.search } },
        {
          category: {
            is: {
              categoryCode: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          type: {
            is: {
              typeCode: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          currentBranch: {
            is: {
              branchCode: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          currentLocation: {
            is: {
              name: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          currentPicEmployee: {
            is: {
              name: {
                contains: parsed.search,
              },
            },
          },
        },
      ],
    });
  }

  return filters.length > 0 ? { AND: filters } : {};
}
