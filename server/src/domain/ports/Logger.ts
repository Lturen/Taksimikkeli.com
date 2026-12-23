/**
 * Portti: lokitus. Lokiin ei salasanaa, tiivistettä, tokenia, IP-osoitetta
 * eikä tilaajan tietoja (arkkitehtuuri.md, kielto 9).
 */
export interface Logger {
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
}
