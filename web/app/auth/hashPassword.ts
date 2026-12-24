/** Salasanan SHA-256-tiiviste, 64 heksamerkkiä (K3b). Selväkielinen salasana ei lähde selaimesta. */
export async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
