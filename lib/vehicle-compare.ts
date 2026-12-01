export const COMPARE_STORAGE_KEY = "prestige-crown-compare";
export const VEHICLES_UPDATED_EVENT = "prestige-crown-vehicles-updated";
export const MAX_COMPARE_VEHICLES = 3;

export function normalizeCompareSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const slugs: string[] = [];

  for (const item of value) {
    if (typeof item !== "string") continue;

    const slug = item.trim();
    if (!slug || seen.has(slug)) continue;

    seen.add(slug);
    slugs.push(slug);

    if (slugs.length === MAX_COMPARE_VEHICLES) break;
  }

  return slugs;
}
