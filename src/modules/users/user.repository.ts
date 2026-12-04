import type { PrismaClient, Role } from "@prisma/client";
import type { CreateUserInput } from "./user.schema";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
};

export interface UserRepository {
  findAll(): Promise<PublicUser[]>;
  findById(id: string): Promise<PublicUser | null>;
  create(data: CreateUserInput): Promise<PublicUser>;
  update(id: string, data: Partial<CreateUserInput>): Promise<PublicUser>;
  delete(id: string): Promise<void>;
  findByEmailWithPassword(
    email: string
  ): Promise<(PublicUser & { password: string }) | null>;
}

const publicFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() {
    return this.db.user.findMany({
      select: publicFields,
      orderBy: { createdAt: "desc" },
    });
  }

  findById(id: string) {
    return this.db.user.findUnique({
      where: { id },
      select: publicFields,
    });
  }

  create(data: CreateUserInput) {
    return this.db.user.create({
      data,
      select: publicFields,
    });
  }

  update(id: string, data: Partial<CreateUserInput>) {
    return this.db.user.update({
      where: { id },
      data,
      select: publicFields,
    });
  }

  findByEmailWithPassword(email: string) {
    return this.db.user.findUnique({
      where: { email },
      select: { ...publicFields, password: true },
    });
  }

  async delete(id: string) {
    await this.db.user.delete({ where: { id } });
  }
}