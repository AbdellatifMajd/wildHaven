import { notFound } from "@/lib/errors";
import type { ContactMessageRepository } from "./contact-message.repository";
import type { CreateContactMessageInput, UpdateContactMessageInput } from "./contact-message.schema";

export class ContactMessageService {
  constructor(private readonly messages: ContactMessageRepository) {}

  list() {
    return this.messages.findAll();
  }

  async findOrFail(id: string) {
    const message = await this.messages.findById(id);
    if (!message) throw notFound("Message");
    return message;
  }

  countWaiting() {
    return this.messages.countWaiting();
  }

  send(input: CreateContactMessageInput) {
    return this.messages.create(input);
  }

  /** Marked again as answered, a message keeps the day of its first answer. */
  async update(id: string, { answered, phone }: UpdateContactMessageInput) {
    const { answeredAt } = await this.findOrFail(id);
    return this.messages.update(id, {
      ...(phone && { phone }),
      ...(answered !== undefined && { answeredAt: answered ? (answeredAt ?? new Date()) : null }),
    });
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.messages.delete(id);
  }
}
