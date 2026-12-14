import { pricingTierSchema, type PricingTier } from "@/modules/experiences/experience.schema";

/** Normalises the `pricing` Json column (invalid entries are dropped), sorted by group size. */
export function toPricingTiers(value: unknown): PricingTier[] {
  if (!Array.isArray(value)) return [];
  return value
    .flatMap((item) => {
      const tier = pricingTierSchema.safeParse(item);
      return tier.success ? [tier.data] : [];
    })
    .sort((a, b) => a.minPeople - b.minPeople);
}
