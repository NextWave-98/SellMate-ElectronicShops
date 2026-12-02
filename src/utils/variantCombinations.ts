// Attribute order and whitespace must not let the same variant be added twice.
export function variantCombinationKey(values: Record<string, string>): string {
  return JSON.stringify(Object.keys(values).sort().map(name => [name, values[name].trim().toLowerCase()]));
}

export function buildVariantCombinations(
  attributes: { name: string; values: string[] }[],
): Record<string, string>[] {
  return attributes.reduce<Record<string, string>[]>(
    (rows, attribute) => rows.flatMap(row => attribute.values.map(value => ({ ...row, [attribute.name]: value.trim() }))),
    [{}],
  );
}
