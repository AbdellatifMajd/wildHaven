import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const FIRST_DRAFTS = "prisma/migrations/20261230110100_first_drafts/migration.sql";

/** A travel guide needs an author: on a new database, this migration found none and only wrote the destinations. */
async function writeFirstDrafts() {
  const sql = readFileSync(FIRST_DRAFTS, "utf8").replace(/^--.*$/gm, "");
  for (const statement of sql.split(/;\s*\n/)) if (statement.trim()) await prisma.$executeRawUnsafe(statement);
}

async function main() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD requis dans .env");

  // ./deploy.sh runs this at every deployment: once there is an administrator, never create another
  // one, or an account renamed or deleted in the dashboard would come back with its first password.
  if ((await prisma.user.count({ where: { role: "ADMIN" } })) > 0) return console.log("Un administrateur existe déjà : rien à créer.");

  await prisma.user.create({ data: { name: "Admin", email, password: await bcrypt.hash(password, 10), role: "ADMIN" } });
  await writeFirstDrafts();
  console.log(`Admin prêt : ${email}`);
}

main().finally(() => prisma.$disconnect());
