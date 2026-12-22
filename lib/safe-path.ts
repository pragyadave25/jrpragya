/** Only lets a sign-in link return to a page on this site. */
export function safePath(path: string | null) {
  return path && /^\/(?![/\\])[\w\-/.#]*$/.test(path) ? path : "/saved";
}
