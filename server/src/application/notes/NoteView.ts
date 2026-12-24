import type { Note } from "../../domain/notes/Note.js";
import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { loadUserNames } from "../shared/userNames.js";

/** Muistiinpano hallinnassa. Kirjoittaja ja liitokset näkyvät niminä (011 O3). */
export interface NoteView {
  id: string;
  content: string;
  authorName: string;
  createdAt: Date;
  editedAt: Date | null;
  vehicle: { id: string; name: string; isDeleted: boolean } | null;
  shift: { id: string; startsAt: Date; endsAt: Date; driverName: string } | null;
  date: string | null;
  canEdit: boolean;
  canDelete: boolean;
}

/** Vain kirjoittaja muokkaa (M5). */
export function canEditNote(note: Note, currentUser: CurrentUser): boolean {
  return note.authorId === currentUser.id;
}

/** Kirjoittaja tai SuperAdmin poistaa (M5). */
export function canDeleteNote(note: Note, currentUser: CurrentUser): boolean {
  return canEditNote(note, currentUser) || currentUser.role === "SuperAdmin";
}

/** Näkymät muistiinpanoista annetussa järjestyksessä. */
export async function toNoteViews(
  repos: Repositories,
  notes: readonly Note[],
  currentUser: CurrentUser,
): Promise<NoteView[]> {
  if (notes.length === 0) return [];
  const vehicleIds = [...new Set(notes.flatMap((n) => n.vehicleId ?? []))];
  const shiftIds = [...new Set(notes.flatMap((n) => n.shiftId ?? []))];
  const vehicles = new Map((await repos.vehicles.listByIds(vehicleIds)).map((v) => [v.id, v]));
  const shifts = new Map((await repos.shifts.listByIds(shiftIds)).map((s) => [s.id, s]));
  const nameOf = await loadUserNames(repos.users, [
    ...notes.map((n) => n.authorId),
    ...[...shifts.values()].map((s) => s.driverId),
  ]);

  return notes.map((note) => {
    const vehicle = note.vehicleId === null ? undefined : vehicles.get(note.vehicleId);
    const shift = note.shiftId === null ? undefined : shifts.get(note.shiftId);
    return {
      id: note.id,
      content: note.content,
      authorName: nameOf(note.authorId),
      createdAt: note.createdAt,
      editedAt: note.editedAt,
      vehicle: vehicle
        ? { id: vehicle.id, name: vehicle.name, isDeleted: vehicle.isDeleted }
        : null,
      shift: shift
        ? {
            id: shift.id,
            startsAt: shift.range.startsAt,
            endsAt: shift.range.endsAt,
            driverName: nameOf(shift.driverId),
          }
        : null,
      date: note.date,
      canEdit: canEditNote(note, currentUser),
      canDelete: canDeleteNote(note, currentUser),
    };
  });
}

/** Näkymä yhdestä muistiinpanosta. */
export async function toNoteView(
  repos: Repositories,
  note: Note,
  currentUser: CurrentUser,
): Promise<NoteView> {
  const [view] = await toNoteViews(repos, [note], currentUser);
  return view as NoteView;
}

/** Näkymät ryhmiteltynä avaimen mukaan, esim. auton tunnisteella. */
export async function groupNoteViews(
  repos: Repositories,
  notes: readonly Note[],
  currentUser: CurrentUser,
  keyOf: (note: Note) => string | null,
): Promise<Map<string, NoteView[]>> {
  const groups = new Map<string, NoteView[]>();
  for (const [index, view] of (await toNoteViews(repos, notes, currentUser)).entries()) {
    const key = keyOf(notes[index] as Note);
    if (key !== null) groups.set(key, [...(groups.get(key) ?? []), view]);
  }
  return groups;
}
