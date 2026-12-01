import bcrypt from "bcryptjs";

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hashed: string): Promise<boolean>;
}

export const bcryptHasher: PasswordHasher = {
  hash: (plain) => bcrypt.hash(plain, 10),
  verify: (plain, hashed) => bcrypt.compare(plain, hashed),
};