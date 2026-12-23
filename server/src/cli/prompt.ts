import type { Settings } from "../domain/ports/Settings.js";

/** Kysymykset käyttäjälle. Pääte toteuttaa tämän, testi antaa valmiit vastaukset. */
export interface Prompt {
  ask(question: string): Promise<string>;
  /** Kysyy niin, ettei vastaus näy ruudulla (001 O10). */
  askHidden(question: string): Promise<string>;
}

/** Komennon tulosteet. */
export interface CommandOutput {
  info(message: string): void;
  error(message: string): void;
}

/**
 * Kysyy uuden salasanan kahdesti piilotettuna ja tarkistaa pituuden (K3), koska use case
 * saa vain tiivisteen. Virheestä tulostetaan syy ja palautetaan `null`.
 */
export async function askNewPassword(
  prompt: Prompt,
  output: CommandOutput,
  settings: Settings,
): Promise<string | null> {
  const password = await prompt.askHidden("Salasana: ");
  const confirmation = await prompt.askHidden("Salasana uudelleen: ");

  if (password === "") {
    output.error("Salasana on pakollinen.");
    return null;
  }
  const length = [...password].length; // merkit, ei UTF-16-yksiköt eikä tavut
  if (length < settings.passwordMinLength || length > settings.passwordMaxLength) {
    output.error(
      `Salasanan pituus on ${settings.passwordMinLength}–${settings.passwordMaxLength} merkkiä.`,
    );
    return null;
  }
  if (password !== confirmation) {
    output.error("Salasanat eivät täsmää.");
    return null;
  }
  return password;
}
