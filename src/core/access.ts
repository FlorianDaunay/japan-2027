/**
 * Access links for the web app: `https://…/#acces=<token>`. The part after `#` never reaches the
 * web server, so the token only travels in the private message that carries the link.
 */
const PARAM = "acces";

/** GitHub tokens are long runs of letters, digits and underscores (`github_pat_…`, `ghp_…`). */
export const isPlausibleToken = (token: string) => /^[A-Za-z0-9_]{30,255}$/.test(token);

/** Token carried by a location hash (`#acces=…`), or null. */
export function tokenFromHash(hash: string): string | null {
  const match = new RegExp(`^#${PARAM}=([^&]+)`).exec(hash);
  if (!match) return null;
  const token = decodeURIComponent(match[1]).trim();
  return isPlausibleToken(token) ? token : null;
}

/** Link to send to a friend; `appUrl` is where the web app is published. */
export function inviteLink(appUrl: string, token: string): string {
  return `${appUrl.replace(/#.*$/, "")}#${PARAM}=${encodeURIComponent(token.trim())}`;
}
