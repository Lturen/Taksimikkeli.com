/** Kävijän evästevalinta tällä laitteella (010 O8). */

export type Consent = "statistics" | "necessary";

const STORAGE_KEY = "evastevalinta";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Voimassa oleva valinta tai `null`, jos sitä ei ole tehty tai se on vanhentunut. */
export function readConsent(maxAgeDays: number): Consent | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as {
      choice: Consent;
      at: number;
    } | null;
    if (!saved || Date.now() - saved.at > maxAgeDays * DAY_MS) return null;
    return saved.choice === "statistics" ? "statistics" : "necessary";
  } catch {
    return null;
  }
}

export function saveConsent(choice: Consent): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice, at: Date.now() }));
}
