import assert from "node:assert/strict";
import test from "node:test";
import { assetFilter } from "../src/features/assets/filter";
import { assetListQuerySchema, NO_LOCATION } from "../src/features/assets/schemas";

const empty = { branchId: "", categoryId: "", typeId: "", status: "", condition: "" };

test("location filter combines locations and unassigned assets within the branch", () => {
  const query = assetListQuerySchema.parse({
    ...empty,
    branchId: "B",
    locationIds: ["L1", "L2", NO_LOCATION],
  });
  assert.deepEqual(assetFilter(query), {
    AND: [
      { currentBranchId: "B" },
      { OR: [{ currentLocationId: { in: ["L1", "L2"] } }, { currentLocationId: null }] },
    ],
  });
});

test("unassigned alone differs from clearing the location filter", () => {
  assert.deepEqual(assetFilter(assetListQuerySchema.parse({ ...empty, locationIds: [NO_LOCATION] })), {
    AND: [{ OR: [{ currentLocationId: null }] }],
  });
  assert.deepEqual(assetFilter(assetListQuerySchema.parse(empty)), {});
});
