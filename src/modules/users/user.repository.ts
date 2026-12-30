import type { Prisma, PrismaClient, Role } from "@prisma/client";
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
  update(id: string, data: Prisma.UserUpdateInput): Promise<PublicUser>;
  /** An update that gives another role. Null, and nothing is written, when `id` is the only administrator. */
  changeRole(id: string, data: Prisma.UserUpdateInput): Promise<PublicUser | null>;
  /** Ends every session of the account; returns the version of the new ones. */
  changePassword(id: string, password: string): Promise<number>;
  passwordOf(id: string): Promise<string | null>;
  /** False, and nothing is deleted, when `id` is the only administrator. */
  delete(id: string): Promise<boolean>;
  findByEmailWithPassword(
    email: string
  ): Promise<(PublicUser & { password: string; sessionVersion: number }) | null>;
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

  update(id: string, data: Prisma.UserUpdateInput) {
    return this.db.user.update({
      where: { id },
      data,
      select: publicFields,
    });
  }

  changeRole(id: string, data: Prisma.UserUpdateInput) {
    return this.unlessLastAdmin(id, (db) => db.user.update({ where: { id }, data, select: publicFields }));
  }

  async changePassword(id: string, password: string) {
    const { sessionVersion } = await this.db.user.update({
      where: { id },
      data: { password, sessionVersion: { increment: 1 } },
      select: { sessionVersion: true },
    });
    return sessionVersion;
  }

  async passwordOf(id: string) {
    return (await this.db.user.findUnique({ where: { id }, select: { password: true } }))?.password ?? null;
  }

  findByEmailWithPassword(email: string) {
    return this.db.user.findUnique({
      where: { email },
      select: { ...publicFields, password: true, sessionVersion: true },
    });
  }

  async delete(id: string) {
    return (await this.unlessLastAdmin(id, (db) => db.user.delete({ where: { id }, select: { id: true } }))) !== null;
  }

  /** The administrators stay locked until `write` is done: two of them who take each other away wait for one another. */
  private unlessLastAdmin<T>(id: string, write: (db: Prisma.TransactionClient) => Promise<T>) {
    return this.db.$transaction(async (tx) => {
      const admins = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM \`User\` WHERE role = 'ADMIN' FOR UPDATE`;
      return admins.some((admin) => admin.id !== id) ? write(tx) : null;
    });
  }
}
