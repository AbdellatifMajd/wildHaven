import { notFound } from "@/lib/errors";
import type { PasswordHasher } from "@/lib/hasher";
import type { UserRepository } from "./user.repository";
import type { CreateUserInput, UpdateUserInput } from "./user.schema";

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
    await this.findOrFail(id);
    return this.users.update(id, await this.hashIfPresent(input));
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.users.delete(id);
  }

  private async hashIfPresent(input: UpdateUserInput) {
    if (!input.password) return input;
    return { ...input, password: await this.hasher.hash(input.password) };
  }
}