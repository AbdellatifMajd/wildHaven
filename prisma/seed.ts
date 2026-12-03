import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD requis dans .env");

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: "Admin", email, password: await bcrypt.hash(password, 10), role: "ADMIN" },
  });
  console.log(`Admin prêt : ${email}`);
}

main().finally(() => prisma.$disconnect());