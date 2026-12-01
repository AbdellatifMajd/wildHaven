import { prisma } from "@/lib/prisma";
import { bcryptHasher } from "@/lib/hasher";
import { PrismaUserRepository } from "./user.repository";
import { UserService } from "./user.service";

export const userService = new UserService(new PrismaUserRepository(prisma), bcryptHasher);
export * from "./user.schema";