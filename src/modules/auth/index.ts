import { prisma } from "@/lib/prisma";
import { bcryptHasher } from "@/lib/hasher";
import { signToken } from "@/lib/auth/jwt";
import { PrismaUserRepository } from "@/modules/users/user.repository";
import { AuthService } from "./auth.service";

export const authService = new AuthService(new PrismaUserRepository(prisma), bcryptHasher, signToken);
export * from "./auth.schema";