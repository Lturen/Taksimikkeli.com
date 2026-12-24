import { z } from "zod";

/** Kyselyparametri `lang`, pakollinen julkisen sivuston reiteillä (rajapinta.md, Kieli; A115). */
export const languageQuerySchema = z.object({ lang: z.enum(["fi", "en"]) });

/** LocalizedText pyynnössä. Puuttuvan suomen hylkää Domain (FINNISH_TEXT_REQUIRED, A115). */
export const localizedTextSchema = z.object({
  fi: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  en: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
});

/** LocalizedText vastauksessa. */
export function toLocalizedText(text: { fi: string; en: string | null }) {
  return { fi: text.fi, en: text.en };
}
