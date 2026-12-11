/** The one `token` query value of an emailed link page, or null. */
export function tokenParam(value: string | string[] | undefined): string | null {
  const token = Array.isArray(value) ? value[0] : value;
  return token ? token.trim() || null : null;
}
