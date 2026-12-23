import type { CreateSuperAdmin } from "../application/users/CreateSuperAdmin.js";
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

/** Riippuvuudet: kaikki parametreina, jotta komennon voi testata ilman päätettä (A107). */
export interface CreateSuperAdminCommandDeps {
  prompt: Prompt;
  output: CommandOutput;
  createSuperAdmin: CreateSuperAdmin;
  settings: Settings;
  /** Tiivistää salasanan kuten frontti: SHA-256, UTF-8, pienet heksamerkit (K3b, ADR 0003). */
  hashPassword: (plain: string) => string;
}

/**
 * Komento `npm run create-superadmin` (K7, 001 O8, O10). Palauttaa poistumiskoodin.
 * Salasanan pituus (K3) tarkistetaan täällä, koska use case saa vain tiivisteen.
 * Salasanaa ei tulosteta eikä anneta parametrina, jottei se jää komentohistoriaan.
 */
export async function runCreateSuperAdmin(deps: CreateSuperAdminCommandDeps): Promise<number> {
  const { prompt, output, settings } = deps;

  const name = await prompt.ask("Nimi: ");
  const email = await prompt.ask("Sähköposti: ");
  const password = await prompt.askHidden("Salasana: ");
  const confirmation = await prompt.askHidden("Salasana uudelleen: ");

  if (password === "") {
    output.error("Salasana on pakollinen.");
    return 1;
  }
  const length = [...password].length; // merkit, ei UTF-16-yksiköt eikä tavut
  if (length < settings.passwordMinLength || length > settings.passwordMaxLength) {
    output.error(
      `Salasanan pituus on ${settings.passwordMinLength}–${settings.passwordMaxLength} merkkiä.`,
    );
    return 1;
  }
  if (password !== confirmation) {
    output.error("Salasanat eivät täsmää.");
    return 1;
  }

  const result = await deps.createSuperAdmin.execute({
    name,
    email,
    password: deps.hashPassword(password),
  });
  if (!result.ok) {
    output.error(result.error.message);
    return 1;
  }

  output.info(`SuperAdmin luotu: ${email.trim().toLowerCase()}`);
  return 0;
}
