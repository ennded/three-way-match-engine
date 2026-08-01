export function normalizeCode(code: string | null | undefined): string {
  if (code === undefined || code === null) return '';
  return String(code).trim().toUpperCase();
}
