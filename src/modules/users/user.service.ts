import { AppError, notFound } from "@/lib/errors";
import type { PasswordHasher } from "@/lib/hasher";
import type { UserRepository } from "./user.repository";
import type { CreateUserInput, UpdateUserInput } from "./user.schema";

/** Without an administrator, nobody could manage the accounts any more. */
const lastAdmin = () => new AppError(409, "LAST_ADMIN", "Il doit rester un administrateur");

export class UserService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  list() {
    return this.users.findAll();
  }

  async findOrFail(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw notFound("Utilisateur");
    return user;
  }

  async create(input: CreateUserInput) {
    const password = await this.hasher.hash(input.password);
    return this.users.create({ ...input, password });
  }

  async update(id: string, input: UpdateUserInput) {
    const user = await this.findOrFail(id);
    const changesRole = input.role !== undefined && input.role !== user.role;
    const data = {
      ...(await this.hashIfPresent(input)),
      ...((changesRole || input.password !== undefined) && { sessionVersion: { increment: 1 } }),
    };
    if (!changesRole) return this.users.update(id, data);
    const updated = await this.users.changeRole(id, data);
    if (!updated) throw lastAdmin();
    return updated;
  }

  /** Returns the new session version: every other session of the account ends. */
  async changeOwnPassword(id: string, currentPassword: string, newPassword: string) {
    const stored = await this.users.passwordOf(id);
    if (!stored || !(await this.hasher.verify(currentPassword, stored))) {
      throw new AppError(403, "WRONG_PASSWORD", "Mot de passe actuel incorrect");
    }
    return this.users.changePassword(id, await this.hasher.hash(newPassword));
  }

  async delete(id: string) {
    await this.findOrFail(id);
    if (!(await this.users.delete(id))) throw lastAdmin();
  }

  private async hashIfPresent(input: UpdateUserInput) {
    if (!input.password) return input;
    return { ...input, password: await this.hasher.hash(input.password) };
  }
}
