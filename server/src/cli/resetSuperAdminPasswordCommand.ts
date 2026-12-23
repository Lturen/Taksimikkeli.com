import type { ResetSuperAdminPassword } from "../application/users/ResetSuperAdminPassword.js";
import type { Settings } from "../domain/ports/Settings.js";
import { askNewPassword, type CommandOutput, type Prompt } from "./prompt.js";

/** Riippuvuudet: kaikki parametreina, jotta komennon voi testata ilman päätettä (A107). */
export interface ResetSuperAdminPasswordCommandDeps {
  prompt: Prompt;
  output: CommandOutput;
  resetSuperAdminPassword: ResetSuperAdminPassword;
  settings: Settings;
  /** Tiivistää salasanan kuten frontti: SHA-256, UTF-8, pienet heksamerkit (K3b, ADR 0003). */
  hashPassword: (plain: string) => string;
}

/**
 * Komento `npm run reset-superadmin-password` (K11, 003 A8). Palauttaa poistumiskoodin.
 * Salasanaa ei tulosteta eikä anneta parametrina, jottei se jää komentohistoriaan.
 */
export async function runResetSuperAdminPassword(
  deps: ResetSuperAdminPasswordCommandDeps,
): Promise<number> {
  const { prompt, output, settings } = deps;

  const email = await prompt.ask("SuperAdminin sähköposti: ");
  const password = await askNewPassword(prompt, output, settings);
  if (password === null) return 1;

  const result = await deps.resetSuperAdminPassword.execute({
    email,
    newPassword: deps.hashPassword(password),
  });
  if (!result.ok) {
    output.error(result.error.message);
    return 1;
  }

  output.info(`Salasana vaihdettu: ${email.trim().toLowerCase()}`);
  return 0;
}
