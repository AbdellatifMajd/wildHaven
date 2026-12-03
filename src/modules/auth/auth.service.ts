import { AppError } from "@/lib/errors";
import type { PasswordHasher } from "@/lib/hasher";
import type { TokenPayload } from "@/lib/auth/jwt";
import type { UserRepository } from "@/modules/users/user.repository";
import type { LoginInput } from "./auth.schema";

type UserFinder = Pick<UserRepository, "findByEmailWithPassword">;
type TokenSigner = (payload: TokenPayload) => Promise<string>;

const invalidCredentials = () =>
  new AppError(401, "INVALID_CREDENTIALS", "Email ou mot de passe incorrect");

export class AuthService {
  constructor(
    private readonly users: UserFinder,
    private readonly hasher: PasswordHasher,
    private readonly sign: TokenSigner,
  ) {}

  async login({ email, password }: LoginInput) {
    const user = await this.users.findByEmailWithPassword(email);
    if (!user || !(await this.hasher.verify(password, user.password))) throw invalidCredentials();

    const { id, name, role } = user;
    return {
      user: { id, name, email: user.email, role },
      token: await this.sign({ sub: id, role }),
    };
  }
}