import { invalidField, notFound } from "@/lib/errors";
import {
  ensureExperience,
  type ExperienceFinder,
} from "@/modules/experiences/experience.guard";
import { toStringList } from "@/utils/images";

import type { BookingRepository, BookingWithExperience } from "./booking.repository";
import type {
  CreateBookingInput,
  AdminCreateBookingInput,
  UpdateBookingInput,
  BookingFilters,
} from "./booking.schema";
import { tripNames } from "./trip-names";

const newReference = () => {
  const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  const random = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `WH-${date}-${random}`;
};

/** A visitor picks one of the experience's own formulas, and must when it has some. */
function checkFormula(formulas: readonly string[], formula?: string) {
  const isValid = formulas.length === 0 ? !formula : formulas.includes(formula ?? "");
  if (!isValid) throw invalidField("formula", "Formule inconnue pour cette expérience");
}

/** The booking as the dashboard reads it: the names of its trip instead of all its texts. */
const toView = ({ experience, ...booking }: BookingWithExperience) => ({
  ...booking,
  experience: { type: experience.type, names: tripNames(experience, booking.formula) },
});

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly experiences: ExperienceFinder,
  ) {}

  async list(filters: BookingFilters) {
    return (await this.bookings.findAll(filters)).map(toView);
  }

  async findOrFail(id: string) {
    const booking = await this.bookings.findById(id);
    if (!booking) throw notFound("Réservation");
    return toView(booking);
  }

  countWaiting() {
    return this.bookings.countWaiting();
  }

  async request(input: CreateBookingInput) {
    const experience = await ensureExperience(this.experiences, input.experienceId, {
      publishedOnly: true,
    });
    checkFormula(toStringList(experience.formulas), input.formula);

    return this.save(input);
  }

  /** The team may leave the formula open: it is settled with the traveller. */
  async create(input: AdminCreateBookingInput) {
    const experience = await ensureExperience(this.experiences, input.experienceId);
    if (input.formula) checkFormula(toStringList(experience.formulas), input.formula);

    return this.save(input);
  }

  async update(id: string, input: UpdateBookingInput) {
    const booking = await this.findOrFail(id);
    if (input.experienceId || input.formula) {
      const experience = await ensureExperience(this.experiences, input.experienceId ?? booking.experienceId);
      if (input.formula) checkFormula(toStringList(experience.formulas), input.formula);
    }

    return this.bookings.update(id, input);
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.bookings.delete(id);
  }

  private save(input: AdminCreateBookingInput) {
    return this.bookings.create({
      ...input,
      email: input.email ?? "",
      phone: input.phone ?? "",
      reference: newReference(),
    });
  }
}
