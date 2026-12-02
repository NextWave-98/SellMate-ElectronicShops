const normalizeSearch = (value: string) => value.replace(/[\u200B-\u200D\uFEFF]/g, '').normalize('NFC').toLowerCase();
export function matchesNameSearch(name: string | null | undefined, search: string): boolean {
  if (name == null) return false;

  const normalizedName = normalizeSearch(name);
  const words = normalizeSearch(search).trim().split(/\s+/);
  return words.every((word) => normalizedName.includes(word));
}
