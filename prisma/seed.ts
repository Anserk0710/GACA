import "dotenv/config";
import { z } from "zod";
import { db } from "../src/lib/prisma/db";
import { hashPassword } from "../src/lib/security/password";

async function main() {
  const email = z
    .email("SEED_ADMIN_EMAIL tidak valid.")
    .parse(process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() ?? "");
  let superAdmin = await db.user.findUnique({
    where: { email },
    select: { id: true, role: true, status: true },
  });
  if (superAdmin) {
    if (superAdmin.role !== "SUPER_ADMIN" || superAdmin.status !== "ACTIVE") {
      throw new Error("Email seed sudah digunakan akun lain atau tidak aktif.");
    }
  } else {
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (
      !password ||
      password.trim().length < 8 ||
      Buffer.byteLength(password) > 72
    ) {
      throw new Error(
        "SEED_ADMIN_PASSWORD wajib diisi, minimal 8 karakter dan maksimal 72 byte.",
      );
    }
    const passwordHash = await hashPassword(password);
    superAdmin = await db.$transaction(async (tx) => {
      const admin = await tx.user.create({
        data: {
          name: process.env.SEED_ADMIN_NAME?.trim() || "Super Admin",
          email,
          passwordHash,
          role: "SUPER_ADMIN",
          status: "ACTIVE",
        },
        select: { id: true, role: true, status: true },
      });
      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: "CREATE",
          tableName: "users",
          recordId: admin.id,
          newValue: { email, role: admin.role, source: "seed" },
        },
      });
      return admin;
    });
  }

  const dps = await db.branch.upsert({
    where: {
      branchCode: "DPS",
    },
    update: {},
    create: {
      branchCode: "DPS",
      name: "Denpasar",
      city: "Denpasar",
      province: "Bali",
      isActive: true,
    },
  });

  const jkt = await db.branch.upsert({
    where: {
      branchCode: "JKT",
    },
    update: {},
    create: {
      branchCode: "JKT",
      name: "Jakarta",
      city: "Jakarta",
      province: "DKI Jakarta",
      isActive: true,
    },
  });

  const departments = [
    { departmentCode: "GA", name: "General Affair", branchId: dps.id },
    { departmentCode: "IT", name: "Information Technology", branchId: dps.id },
    { departmentCode: "HRD", name: "Human Resource", branchId: dps.id },
    { departmentCode: "FIN", name: "Finance", branchId: jkt.id },
  ];

  for (const department of departments) {
    await db.department.upsert({
      where: {
        branchId_departmentCode: {
          branchId: department.branchId,
          departmentCode: department.departmentCode,
        },
      },
      update: {},
      create: {
        ...department,
        isActive: true,
      },
    });
  }

  const locations = [
    { locationCode: "GDG-GA", name: "Gudang GA", branchId: dps.id },
    { locationCode: "R-IT", name: "Ruang IT", branchId: dps.id },
    { locationCode: "LOB", name: "Lobby", branchId: dps.id },
    { locationCode: "MTG", name: "Meeting Room", branchId: jkt.id },
  ];

  for (const location of locations) {
    await db.location.upsert({
      where: {
        branchId_locationCode: {
          branchId: location.branchId,
          locationCode: location.locationCode,
        },
      },
      update: {},
      create: {
        ...location,
        isActive: true,
      },
    });
  }

  const categories = [
    { categoryCode: "ELK", name: "Electronic" },
    { categoryCode: "FUR", name: "Furniture" },
    { categoryCode: "APR", name: "APAR" },
  ];

  const categoryMap = new Map<string, string>();

  for (const category of categories) {
    const createdCategory = await db.assetCategory.upsert({
      where: {
        categoryCode: category.categoryCode,
      },
      update: {},
      create: {
        ...category,
        isActive: true,
      },
    });

    categoryMap.set(createdCategory.categoryCode, createdCategory.id);
  }

  const assetTypes = [
    { typeCode: "MNTR", name: "Monitor", categoryCode: "ELK" },
    { typeCode: "LPTP", name: "Laptop", categoryCode: "ELK" },
    { typeCode: "CHER", name: "Chair", categoryCode: "FUR" },
    { typeCode: "TABC", name: "Table", categoryCode: "FUR" },
    { typeCode: "TABC", name: "Tabung APAR", categoryCode: "APR" },
  ];

  for (const type of assetTypes) {
    const categoryId = categoryMap.get(type.categoryCode);

    if (!categoryId) {
      throw new Error(`Category ${type.categoryCode} tidak ditemukan.`);
    }

    await db.assetType.upsert({
      where: {
        categoryId_typeCode: {
          categoryId,
          typeCode: type.typeCode,
        },
      },
      update: {},
      create: {
        categoryId,
        typeCode: type.typeCode,
        name: type.name,
        isActive: true,
      },
    });
  }

  await db.appSetting.upsert({
    where: {
      key: "numbering",
    },
    update: {},
    create: {
      key: "numbering",
      description: "Pengaturan awal format nomor dokumen GACA",
      value: {
        assetRunningNumberPadding: 4,
      },
      updatedByUserId: superAdmin.id,
    },
  });

  console.log("Seed selesai.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
