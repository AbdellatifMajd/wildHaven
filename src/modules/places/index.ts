import { prisma } from "@/lib/prisma";
import { PrismaPlaceRepository } from "./place.repository";
import { PlaceService } from "./place.service";

export const placeService = new PlaceService(new PrismaPlaceRepository(prisma));
export * from "./place.schema";
