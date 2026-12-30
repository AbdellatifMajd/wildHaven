import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** One client, so one pool of connections: the proxy, the API and the pages are separate bundles. */
export const prisma = (globalForPrisma.prisma ??= new PrismaClient());
