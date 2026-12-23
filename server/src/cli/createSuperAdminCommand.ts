import type { CreateSuperAdmin } from "../application/users/CreateSuperAdmin.js";
import type { Settings } from "../domain/ports/Settings.js";
import { askNewPassword, type CommandOutput, type Prompt } from "./prompt.js";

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
 * Salasanaa ei tulosteta eikä anneta parametrina, jottei se jää komentohistoriaan.
 */
export async function runCreateSuperAdmin(deps: CreateSuperAdminCommandDeps): Promise<number> {
  const { prompt, output, settings } = deps;

  const name = await prompt.ask("Nimi: ");
  const email = await prompt.ask("Sähköposti: ");
  const password = await askNewPassword(prompt, output, settings);
  if (password === null) return 1;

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
