/**
 * Only same-origin relative paths are allowed as post-login destinations, which
 * prevents open redirects such as "//evil.example" or "/\\evil.example".
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/dashboard";
  if (/[\u0000-\u001f]/.test(next)) return "/dashboard";
  return next;
}
