import { invalidField, notFound } from "@/lib/errors";
import {
  ensureExperience,
  type ExperienceFinder,
} from "@/modules/experiences/experience.guard";
import { toStringList } from "@/utils/images";

import type { BookingRepository } from "./booking.repository";
import type {
  CreateBookingInput,
  AdminCreateBookingInput,
  UpdateBookingInput,
  BookingFilters,
} from "./booking.schema";

const newReference = () => {
  const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  const random = crypto.randomUUID().slice(0, 4).toUpperCase();
  return `WH-${date}-${random}`;
};

/** A visitor picks one of the experience's own formulas, and must when it has some. */
function checkFormula(formulas: readonly string[], formula?: string) {
  const isValid = formulas.length === 0 ? !formula : formulas.includes(formula ?? "");
  if (!isValid) throw invalidField("formula", "Formule inconnue pour cette expérience");
}

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly experiences: ExperienceFinder,
  ) {}

  list(filters: BookingFilters) {
    return this.bookings.findAll(filters);
  }

  async findOrFail(id: string) {
    const booking = await this.bookings.findById(id);
    if (!booking) throw notFound("Réservation");
    return booking;
  }

  async request(input: CreateBookingInput) {
    const experience = await ensureExperience(this.experiences, input.experienceId, {
      publishedOnly: true,
    });
    checkFormula(toStringList(experience.formulas), input.formula);

    return this.save(input);
  }

  async create(input: AdminCreateBookingInput) {
    await ensureExperience(this.experiences, input.experienceId);
    return this.save(input);
  }

  async update(id: string, input: UpdateBookingInput) {
    await this.findOrFail(id);

    if (input.experienceId)
      await ensureExperience(this.experiences, input.experienceId);

    return this.bookings.update(id, input);
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.bookings.delete(id);
  }

  private save(input: AdminCreateBookingInput) {
    return this.bookings.create({
      ...input,
      reference: newReference(),
    });
  }
}