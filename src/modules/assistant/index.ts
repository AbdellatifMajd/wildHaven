import { prisma } from "@/lib/prisma";
import { assistantConfig } from "./assistant.config";
import { PrismaAssistantRepository } from "./assistant.repository";
import { AssistantService } from "./assistant.service";
import { ask } from "./providers/ask";
import { readPhoto, testPicture } from "./tasks/photos";

export const assistantService = new AssistantService(
  new PrismaAssistantRepository(prisma),
  { read: readPhoto, test: testPicture },
  assistantConfig,
  ask,
);
export * from "./assistant.schema";
