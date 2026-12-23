import type { Prisma } from "@/generated/prisma/client";
import { NO_LOCATION, type AssetListQueryData } from "./schemas";

export function assetFilter(
  parsed: AssetListQueryData,
): Prisma.AssetWhereInput {
  const filters: Prisma.AssetWhereInput[] = [];

  if (parsed.branchId) {
    filters.push({ currentBranchId: parsed.branchId });
  }

  if (parsed.locationIds.length) {
    const ids = parsed.locationIds.filter((id) => id !== NO_LOCATION);
    const locations: Prisma.AssetWhereInput[] = [];
    if (ids.length) locations.push({ currentLocationId: { in: ids } });
    if (parsed.locationIds.includes(NO_LOCATION)) {
      locations.push({ currentLocationId: null });
    }
    filters.push({ OR: locations });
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
