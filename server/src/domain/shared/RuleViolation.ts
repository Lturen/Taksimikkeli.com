/**
 * Säännön hylkäys. `code` on rajapinta.md:n virhekoodi, `message` suomeksi ja
 * `details` koodikohtaista lisätietoa (esim. `field`, `reason`, `retryAfterSeconds`).
 */
export interface RuleViolation {
  readonly code: string;
  readonly message: string;
  readonly details?: Readonly<Record<string, unknown>>;
}

/** Luo hylkäyksen. `details` jätetään pois, jos sitä ei anneta. */
export function ruleViolation(
  code: string,
  message: string,
  details?: Record<string, unknown>,
): RuleViolation {
  return details === undefined ? { code, message } : { code, message, details };
}
