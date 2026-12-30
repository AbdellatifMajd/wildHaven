/**
 * The page of the dashboard asked before signing in (`?next=`), or null. The address is read as a
 * browser reads it: "/admin/..//example.com" begins like one of ours and leaves the site.
 */
export function returnPath(next: string | null, origin: string) {
  if (!next) return null;
  try {
    const url = new URL(next, origin);
    return url.origin === origin && /^\/admin(\/|$)/.test(url.pathname) ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}
