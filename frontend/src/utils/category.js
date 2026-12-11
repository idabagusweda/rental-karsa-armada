const CATEGORY_ALIASES = [
  { match: /multi-purpose|mpv/i, short: "MPV" },
  { match: /sport utility|suv/i, short: "SUV" },
  { match: /minibus/i, short: "Minibus" },
  { match: /sedan/i, short: "Sedan" },
  { match: /luxury/i, short: "Luxury Car" },
  { match: /hybrid|electric|\bev\b/i, short: "Hybrid & EV" },
];

/**
 * Label kategori pendek yang dipakai filter, kartu, dan chip.
 * Nama API seperti "Multi-Purpose Vehicle (MPV)" diringkas menjadi "MPV",
 * sedangkan nama tanpa akronim tetap dipakai apa adanya.
 */
export function shortCategoryName(input) {
  const raw =
    typeof input === "string"
      ? input
      : input?.category?.name ||
        input?.category_name ||
        input?.name ||
        "";

  if (!raw) return "Kendaraan";

  const parenthesis = raw.match(/\(([^)]+)\)/);
  if (parenthesis) return parenthesis[1].trim();

  const alias = CATEGORY_ALIASES.find((item) => item.match.test(raw));
  return alias ? alias.short : raw;
}

export default shortCategoryName;
