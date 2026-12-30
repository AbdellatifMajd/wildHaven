import { prisma } from "@/lib/prisma";
import { newPlaces } from "@/modules/shared/order";

/** Puts the experiences in the order of `ids`: all of them, although the site shows the treks and the excursions apart. */
export async function orderExperiences(ids: readonly string[]) {
  const rows = await prisma.experience.findMany({ select: { id: true, sortOrder: true, updatedAt: true } });
  const places = newPlaces(rows, ids);
  await prisma.$transaction(places.map(({ id, ...data }) => prisma.experience.update({ where: { id }, data })));
}
