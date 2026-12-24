import { Prisma } from "../generated/client.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Onko merkkijono UUID. Muu arvo ei voi olla minkään rivin tunniste, ja kysely kaatuisi siihen. */
export function isUuid(id: string): boolean {
  return UUID.test(id);
}

/** Onko virhe uniikin indeksin hylkäys (P2002) annetussa sarakkeessa. */
export function isUniqueViolation(error: unknown, column: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    JSON.stringify(error.meta ?? {}).includes(column)
  );
}

/** Onko virhe annetun exclusion constraintin hylkäys. Prismalla ei ole sille omaa virhekoodia. */
export function isExclusionViolation(error: unknown, constraint: string): boolean {
  return error instanceof Error && error.message.includes(constraint);
}
