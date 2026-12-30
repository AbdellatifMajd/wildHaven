import { AppError } from "@/lib/errors";
import type { PasswordHasher } from "@/lib/hasher";
import type { TokenPayload } from "@/lib/auth/jwt";
import type { UserRepository } from "@/modules/users/user.repository";
import type { LoginInput } from "./auth.schema";

type UserFinder = Pick<UserRepository, "findByEmailWithPassword">;
type TokenSigner = (payload: TokenPayload) => Promise<string>;

/** Hash of a random password nobody knows: an unknown address takes as long as a wrong password. */
const DECOY_HASH = "$2b$10$w6.IOR4Moh9wjWelrlUSG.lkr042.GbyQ2Actngez9LJrkMzRQcUa";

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
    const isValid = await this.hasher.verify(password, user?.password ?? DECOY_HASH);
    if (!user || !isValid) throw invalidCredentials();

    const { id, name, role, sessionVersion } = user;
    return {
      user: { id, name, email: user.email, role },
      token: await this.sign({ sub: id, role, version: sessionVersion }),
    };
  }
}