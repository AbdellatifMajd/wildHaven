import type { PrismaClient, ContactMessage } from "@prisma/client";
import type { CreateContactMessageInput } from "./contact-message.schema";

export interface ContactMessageRepository {
  findAll(): Promise<ContactMessage[]>;
  findById(id: string): Promise<ContactMessage | null>;
  /** Messages that nobody has answered yet. */
  countWaiting(): Promise<number>;
  create(data: CreateContactMessageInput): Promise<ContactMessage>;
  update(id: string, data: Partial<Pick<ContactMessage, "phone" | "answeredAt">>): Promise<ContactMessage>;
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

  countWaiting() {
    return this.db.contactMessage.count({ where: { answeredAt: null } });
  }

  create(data: CreateContactMessageInput) {
    return this.db.contactMessage.create({ data });
  }

  update(id: string, data: Partial<Pick<ContactMessage, "phone" | "answeredAt">>) {
    return this.db.contactMessage.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.db.contactMessage.delete({ where: { id } });
  }
}
