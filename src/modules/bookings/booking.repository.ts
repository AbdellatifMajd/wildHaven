import type { PrismaClient, Booking } from "@prisma/client";
import type { AdminCreateBookingInput, UpdateBookingInput, BookingFilters } from "./booking.schema";

export type BookingWithExperience = Booking & {
  experience: { title: string; type: "EXCURSION" | "TOUR" };
};

export type BookingData = AdminCreateBookingInput & { reference: string };

export interface BookingRepository {
  findAll(filters: BookingFilters): Promise<BookingWithExperience[]>;
  findById(id: string): Promise<BookingWithExperience | null>;
  create(data: BookingData): Promise<Booking>;
  update(id: string, data: UpdateBookingInput): Promise<Booking>;
  delete(id: string): Promise<void>;
}

const withExperience = { experience: { select: { title: true, type: true } } } as const;

export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll(filters: BookingFilters) {
    return this.db.booking.findMany({
      where: filters,
      include: withExperience,
      orderBy: { createdAt: "desc" },
    });
  }

  findById(id: string) {
    return this.db.booking.findUnique({ where: { id }, include: withExperience });
  }

  create(data: BookingData) {
    return this.db.booking.create({ data });
  }

  update(id: string, data: UpdateBookingInput) {
    return this.db.booking.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.db.booking.delete({ where: { id } });
  }
}