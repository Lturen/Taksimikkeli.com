import { z } from "zod";

/** Kyselyparametri `page`, alkaen 1 ja oletuksena 1 (rajapinta.md, Listat ja sivutus). */
export const pageQuerySchema = z.object({
  page: z
    .string()
    .regex(/^[1-9]\d{0,5}$/)
    .transform(Number)
    .default(1),
});
