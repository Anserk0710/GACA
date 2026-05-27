import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL belum diisi.");
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
});

const db = new PrismaClient({
  adapter,
});

async function main() {
  const adminName = process.env.SEED_ADMIN_NAME ?? "Super Admin";
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "superadmin@gaca.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin12Tiga";

  if (adminPassword.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD minimal 8 karakter.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const superAdmin = await db.user.upsert({
    where: {
      email: adminEmail,
    },
    update: {
      name: adminName,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      passwordHash,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });

  await db.auditLog.create({
    data: {
      userId: superAdmin.id,
      action: "CREATE",
      tableName: "users",
      recordId: superAdmin.id,
      newValue: {
        email: superAdmin.email,
        role: superAdmin.role,
        source: "seed",
      },
    },
  });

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
    { categoryCode: "VEH", name: "Vehicle" },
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
    { typeCode: "CAR", name: "Car", categoryCode: "VEH" },
    { typeCode: "MCYC", name: "Motorcycle", categoryCode: "VEH" },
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
        transferRunningNumberPadding: 6,
        baRunningNumberPadding: 6,
      },
      updatedByUserId: superAdmin.id,
    },
  });

  console.log("Seed selesai.");
  console.log(`SUPER_ADMIN email: ${adminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
