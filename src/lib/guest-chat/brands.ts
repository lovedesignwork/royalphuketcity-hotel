import { categories } from "./types";

export const brands = {
  hotel: "Royal Phuket City Hotel",
  twist: "TWIST",
  yanlong: "Yan Long",
  spa: "Royal Wellness Spa",
} as const;
export type Brand = keyof typeof brands;
export function isBrand(value: unknown): value is Brand {
  return typeof value === "string" && Object.hasOwn(brands, value);
}
export const brandOptions = Object.entries(brands).map(([value, label]) => ({
  value,
  label,
}));

const common = [
  "Hours and contact",
  "Reservations",
  "Offers",
  "Policies",
  "Getting here",
  "Other",
];
const dining = ["Menu and prices", "Private dining", ...common];
export const brandCategories: Record<Brand, readonly string[]> = {
  hotel: categories,
  twist: [...dining, "Events"],
  yanlong: dining,
  spa: ["Treatments and prices", "Packages", ...common],
};
