import { prisma } from "@/lib/prisma";
import { PrismaContactMessageRepository } from "./contact-message.repository";
import { ContactMessageService } from "./contact-message.service";

export const contactMessageService = new ContactMessageService(
  new PrismaContactMessageRepository(prisma),
);
export * from "./contact-message.schema";