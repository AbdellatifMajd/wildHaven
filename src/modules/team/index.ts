import { prisma } from "@/lib/prisma";
import { deleteUploads } from "@/lib/storage";
import { PrismaTeamRepository } from "./team.repository";
import { TeamService } from "./team.service";

export const teamService = new TeamService(new PrismaTeamRepository(prisma), deleteUploads);
export * from "./team.schema";
export * from "./team.texts";
