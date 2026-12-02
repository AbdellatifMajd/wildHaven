import type { PrismaClient, ContactMessage } from "@prisma/client";
import type { CreateContactMessageInput } from "./contact-message.schema";

export interface ContactMessageRepository {
  findAll(): Promise<ContactMessage[]>;
  findById(id: string): Promise<ContactMessage | null>;
  create(data: CreateContactMessageInput): Promise<ContactMessage>;
  delete(id: string): Promise<void>;
}

export class PrismaContactMessageRepository implements ContactMessageRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() {
    return this.db.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  }

  findById(id: string) {
    return this.db.contactMessage.findUnique({ where: { id } });
  }

  create(data: CreateContactMessageInput) {
    return this.db.contactMessage.create({ data });
  }

  async delete(id: string) {
    await this.db.contactMessage.delete({ where: { id } });
  }
}