import { z } from "zod";
import type { NoteView } from "../../application/notes/NoteView.js";
import { formatDateTime } from "./dateTime.js";
import { pageQuerySchema } from "./pageQuery.js";

const optionalId = z
  .string()
  .nullish()
  .transform((value) => value ?? null);

/** POST /api/notes ja PUT /api/notes/{id}. */
export const noteRequestSchema = z.object({
  content: z.string(),
  vehicleId: optionalId,
  shiftId: optionalId,
  date: z.iso
    .date()
    .nullish()
    .transform((value) => value ?? null),
});

/** GET /api/notes. Aikavälistä annetaan molemmat päivät tai ei kumpaakaan. */
export const notesQuerySchema = pageQuerySchema
  .extend({
    vehicleId: z.string().optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .refine(({ from, to }) => (from === undefined) === (to === undefined));

/** Note (rajapinta.md). */
export function toNoteResponse(note: NoteView, timeZone: string) {
  const { shift, editedAt } = note;
  return {
    ...note,
    createdAt: formatDateTime(note.createdAt, timeZone),
    editedAt: editedAt && formatDateTime(editedAt, timeZone),
    shift: shift && {
      ...shift,
      startsAt: formatDateTime(shift.startsAt, timeZone),
      endsAt: formatDateTime(shift.endsAt, timeZone),
    },
  };
}
