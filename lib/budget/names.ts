/** Income, group, and line item names. Same rules as the Plan screen. */
export function cleanName(value: string) {
  const name = value.trim();
  if (!name) return null;
  if (name.length > 80) return name.slice(0, 80);
  return name;
}

/** Transaction notes. Blank becomes null. Longer text is cut to 200 characters. */
export function cleanDescription(value: string) {
  const description = value.trim();
  if (!description) return null;
  if (description.length > 200) return description.slice(0, 200);
  return description;
}
