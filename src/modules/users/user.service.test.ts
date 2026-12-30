import assert from "node:assert/strict";
import { test } from "node:test";
import type { Role } from "@prisma/client";
import { AppError } from "@/lib/errors";
import type { PublicUser, UserRepository } from "./user.repository";
import { createUserSchema, ownPasswordSchema, updateUserSchema } from "./user.schema";
import { UserService } from "./user.service";

type Row = PublicUser & { password: string; sessionVersion: number };

const row = (id: string, role: Role): Row => ({
  id,
  role,
  name: `Test ${id}`,
  email: `${id}@example.com`,
  password: "hash:the current password",
  sessionVersion: 1,
  createdAt: new Date("2026-01-02T00:00:00.000Z"),
});

/** A service on accounts kept in memory. */
function serviceOn(...rows: Row[]) {
  const find = (id: string) => rows.find((user) => user.id === id) ?? null;
  const hasOtherAdmin = (id: string) => rows.some((user) => user.role === "ADMIN" && user.id !== id);
  const change = (id: string, { sessionVersion, ...data }: Record<string, unknown>) => {
    const user = find(id)!;
    return Object.assign(user, data, sessionVersion ? { sessionVersion: user.sessionVersion + 1 } : {});
  };
  const repository: UserRepository = {
    findAll: async () => rows,
    findById: async (id) => find(id),
    create: async (data) => Object.assign(row("new", data.role ?? "USER"), data),
    update: async (id, data) => change(id, data),
    changeRole: async (id, data) => (hasOtherAdmin(id) ? change(id, data) : null),
    changePassword: async (id, password) => change(id, { password, sessionVersion: true }).sessionVersion,
    passwordOf: async (id) => find(id)?.password ?? null,
    delete: async (id) => hasOtherAdmin(id) && rows.splice(rows.findIndex((user) => user.id === id), 1).length > 0,
    findByEmailWithPassword: async () => null,
  };
  const hasher = { hash: async (text: string) => `hash:${text}`, verify: async (text: string, hash: string) => hash === `hash:${text}` };
  return { service: new UserService(repository, hasher), rows };
}

const refused = (code: string) => (error: unknown) => error instanceof AppError && error.code === code;

test("the last administrator keeps the role and the account", async () => {
  const { service, rows } = serviceOn(row("admin", "ADMIN"), row("editor", "EDITOR"));
  await assert.rejects(service.update("admin", { role: "EDITOR" }), refused("LAST_ADMIN"));
  await assert.rejects(service.delete("admin"), refused("LAST_ADMIN"));
  await service.update("editor", { role: "ADMIN" });
  await service.update("admin", { role: "EDITOR" });
  assert.deepEqual(rows.map(({ role }) => role), ["EDITOR", "ADMIN"]);
});

test("another role or another password ends the sessions, another name does not", async () => {
  const { service, rows } = serviceOn(row("admin", "ADMIN"), row("editor", "EDITOR"));
  await service.update("editor", { name: "Another name", role: "EDITOR" });
  assert.equal(rows[1].sessionVersion, 1);
  await service.update("editor", { password: "a new password" });
  assert.deepEqual([rows[1].password, rows[1].sessionVersion], ["hash:a new password", 2]);
  await service.update("editor", { role: "ADMIN" });
  assert.equal(rows[1].sessionVersion, 3);
});

test("the own password asks for the current one, and ends the other sessions", async () => {
  const { service, rows } = serviceOn(row("editor", "EDITOR"));
  await assert.rejects(service.changeOwnPassword("editor", "a wrong password", "another password"), refused("WRONG_PASSWORD"));
  assert.equal(rows[0].sessionVersion, 1);
  assert.equal(await service.changeOwnPassword("editor", "the current password", "another password"), 2);
  assert.equal(rows[0].password, "hash:another password");
});

test("a password has 12 characters, and nothing that would be cut", () => {
  const user = { name: "Test", email: "Test@Example.com", password: "12 character" };
  assert.equal(createUserSchema.parse(user).email, "test@example.com");
  assert.equal(createUserSchema.safeParse({ ...user, password: "11 letters." }).success, false);
  assert.equal(updateUserSchema.safeParse({ password: "é".repeat(37) }).success, false);
  assert.equal(ownPasswordSchema.safeParse({ currentPassword: "", newPassword: "12 character" }).success, false);
});
