import { notFound } from "@/lib/errors";
import type { ExperienceRepository } from "@/modules/experiences/experience.repository";
import type { BookingRepository } from "./booking.repository";
import type {
  CreateBookingInput, AdminCreateBookingInput, UpdateBookingInput, BookingFilters,
} from "./booking.schema";

type ExperienceFinder = Pick<ExperienceRepository, "findById">;

const newReference = () => {
  const date = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  const random = crypto.randomUUID().slice(0, 4).toUpperCase();
  return `WH-${date}-${random}`;
};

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
    await this.ensureExperience(input.experienceId, { publishedOnly: true });
    return this.save(input);
  }

  async create(input: AdminCreateBookingInput) {
    await this.ensureExperience(input.experienceId);
    return this.save(input);
  }

  async update(id: string, input: UpdateBookingInput) {
    await this.findOrFail(id);
    if (input.experienceId) await this.ensureExperience(input.experienceId);
    return this.bookings.update(id, input);
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.bookings.delete(id);
  }

  private save(input: AdminCreateBookingInput) {
    return this.bookings.create({ ...input, reference: newReference() });
  }

  private async ensureExperience(id: string, { publishedOnly = false } = {}) {
    const experience = await this.experiences.findById(id);
    if (!experience || (publishedOnly && !experience.published)) throw notFound("Expérience");
  }
}