import { notFound } from "@/lib/errors";
import type { ContactMessageRepository } from "./contact-message.repository";
import type { CreateContactMessageInput } from "./contact-message.schema";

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

  send(input: CreateContactMessageInput) {
    return this.messages.create(input);
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.messages.delete(id);
  }
}