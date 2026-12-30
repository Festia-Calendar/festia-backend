import {
  PrismaClient,
  Gender,
  UserStatus,
} from "@prisma/client";

import bcrypt from "bcrypt";

const prisma = new PrismaClient();

// กำหนดรหัสผ่านเริ่มต้นไว้ในไฟล์โดยตรง
const SUPER_ADMIN_PASSWORD = "123456";
const ADMIN_PASSWORD = "123456";

// =========================================================
// GET OR CREATE ROLE
// =========================================================

async function getOrCreateRole(name: string) {
  const existingRole = await prisma.role.findFirst({
    where: { name },
  });

  if (existingRole) {
    return existingRole;
  }

  return prisma.role.create({
    data: { name },
  });
}

// =========================================================
// CREATE OR UPDATE USER
// =========================================================

async function createOrUpdateUser(data: {
  roleId: number;
  username: string;
  email: string;
  password: string;
  fname: string;
  lname: string;
  phone: string;
  gender: Gender;
}) {
  const existingUser = await prisma.user.findFirst({
    where: { username: data.username },
  });

  if (existingUser) {
    return prisma.user.update({
      where: { id: existingUser.id },
      data: {
        roleId: data.roleId,
        email: data.email,
        password: data.password,
        fname: data.fname,
        lname: data.lname,
        phone: data.phone,
        gender: data.gender,
        status: UserStatus.ACTIVE,
        isDeleted: false,
      },
    });
  }

  return prisma.user.create({
    data: {
      ...data,
      status: UserStatus.ACTIVE,
      isDeleted: false,
    },
  });
}

// =========================================================
// MAIN
// =========================================================

async function main() {
  console.log("");
  console.log("======================================");
  console.log("🌱 START USER SEEDING");
  console.log("======================================");

  // =======================================================
  // ROLES
  // =======================================================

  console.log("🔐 Creating roles...");

  const superAdminRole = await getOrCreateRole("SUPER_ADMIN");
  const adminRole = await getOrCreateRole("ADMIN");

  // =======================================================
  // PASSWORD
  // =======================================================

  console.log("🔒 Hashing passwords...");

  const superAdminHashedPassword = await bcrypt.hash(
    SUPER_ADMIN_PASSWORD,
    10,
  );

  const adminHashedPassword = await bcrypt.hash(
    ADMIN_PASSWORD,
    10,
  );

  // =======================================================
  // USERS
  // =======================================================

  console.log("👤 Creating users...");

  await createOrUpdateUser({
    roleId: superAdminRole.id,
    username: "superadmin",
    email: "superadmin@example.com",
    password: superAdminHashedPassword,
    fname: "Super",
    lname: "Admin",
    phone: "0800000001",
    gender: Gender.MALE,
  });

  await createOrUpdateUser({
    roleId: adminRole.id,
    username: "admin",
    email: "admin@example.com",
    password: adminHashedPassword,
    fname: "System",
    lname: "Admin",
    phone: "0800000002",
    gender: Gender.MALE,
  });

  // =======================================================
  // SUMMARY
  // =======================================================

  const userCount = await prisma.user.count();
  const roleCount = await prisma.role.count();

  console.log("");
  console.log("======================================");
  console.log("🎉 USER SEED COMPLETE");
  console.log("======================================");

  console.log(`👤 Users : ${userCount}`);
  console.log(`🔐 Roles : ${roleCount}`);

  // =======================================================
  // LOGIN
  // =======================================================

  console.log("");
  console.log("======================================");
  console.log("🔐 LOGIN");
  console.log("======================================");

  console.log("");
  console.log("Super Admin");
  console.log("username: superadmin");
  console.log(`password: ${SUPER_ADMIN_PASSWORD}`);

  console.log("");
  console.log("Admin");
  console.log("username: admin");
  console.log(`password: ${ADMIN_PASSWORD}`);

  console.log("");
  console.log("======================================");
}

// =========================================================
// RUN
// =========================================================

main()
  .catch((error) => {
    console.error("");
    console.error("❌ USER SEED ERROR");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });