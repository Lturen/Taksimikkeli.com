import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData, useSearchParams, type ClientLoaderFunctionArgs } from "react-router";
import { createNote, deleteNote, listNotes, updateNote, type NoteInput } from "../../api/notes";
import { getCalendar } from "../../api/shifts";
import type { Note, Vehicle } from "../../api/types";
import { listVehicles } from "../../api/vehicles";
import { adminLoader } from "../../auth/adminLoader";
import { Button } from "../../components/Button";
import { DataView, Loading } from "../../components/DataView";
import { DeleteButton } from "../../components/DeleteButton";
import { Editor } from "../../components/Editor";
import { FieldErrors } from "../../components/errors";
import { SelectField, TextField } from "../../components/fields";
import { FieldRow, Form, type Values } from "../../components/Form";
import { NoteInfo } from "../../components/NoteList";
import { PAGE_PARAMETER, Pagination } from "../../components/Pagination";
import { useSettings } from "../../components/SettingsContext";
import { Paragraphs } from "../../components/Text";
import { useEditor } from "../../components/useEditor";
import { addDays, formatDate, isDate, today } from "../../i18n/dates";
import { useLanguage } from "../../i18n/language";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url }, async () => {
    const search = url.searchParams;
    const [notes, vehicles] = await Promise.all([
      listNotes({
        page: search.get(PAGE_PARAMETER),
        vehicleId: search.get("auto"),
        from: search.get("alku"),
        to: search.get("loppu"),
      }),
      listVehicles(),
    ]);
    return { notes, vehicles };
  });

export const HydrateFallback = Loading;

const ROWS = 10; // ui.md, Muistiinpanot: laatikko on valmiiksi iso

/** Muistiinpanot (011). Kalenterista ja autolistalta tullaan valmiiksi täytettyyn lomakkeeseen. */
export default function Notes() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  const [search] = useSearchParams();
  const editor = useEditor<Note>(search.has("uusi") ? "new" : null);
  return (
    <>
      <div className={styles.top}>
        <h1>{t("admin.pages.notes")}</h1>
        <Button look="primary" onClick={() => editor.open("new")}>
          {t("notes.new")}
        </Button>
      </div>
      <DataView content={content}>
        {({ notes, vehicles }) => (
          <>
            {editor.target ? (
              <NoteForm
                key={editor.existing?.id ?? "new"}
                note={editor.existing}
                vehicles={vehicles}
                onSaved={editor.saved}
                onCancel={editor.close}
              />
            ) : (
              <Filter key={search.toString()} vehicles={vehicles} />
            )}
            {notes.items.length === 0 ? (
              <p>{t("notes.empty")}</p>
            ) : (
              <ul className={styles.list}>
                {notes.items.map((note) => (
                  <NoteItem key={note.id} note={note} onEdit={() => editor.open(note)} />
                ))}
              </ul>
            )}
            <Pagination page={notes} />
          </>
        )}
      </DataView>
    </>
  );
}

function NoteItem({ note, onEdit }: { note: Note; onEdit: () => void }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const links = [
    note.vehicle && note.vehicle.name + (note.vehicle.isDeleted ? ` (${t("states.deleted")})` : ""),
    note.shift && `${note.shift.driverName}, ${formatDate(lang, note.shift.startsAt, "dateTime")}`,
    note.date && formatDate(lang, note.date, "date"),
  ].filter(Boolean);
  return (
    <li className={styles.item}>
      <Paragraphs text={note.content} />
      {links.length > 0 && <p>{t("notes.linked", { target: links.join(" · ") })}</p>}
      <NoteInfo note={note} />
      <div className={styles.actions}>
        {note.canEdit && <Button onClick={onEdit}>{t("actions.edit")}</Button>}
        {note.canDelete && (
          <DeleteButton question={t("notes.deleteQuestion")} onDelete={() => deleteNote(note.id)} />
        )}
      </div>
    </li>
  );
}

/** Rajaus autolla ja aikavälillä. Rajaus on osoitteessa, joten selaimen Takaisin toimii. */
function Filter({ vehicles }: { vehicles: Vehicle[] }) {
  const { t } = useTranslation();
  const [search, setSearch] = useSearchParams();

  async function submit(values: Values) {
    const chosen = {
      auto: values.optional("auto"),
      alku: values.optional("alku"),
      loppu: values.optional("loppu"),
    };
    if (Boolean(chosen.alku) !== Boolean(chosen.loppu)) {
      // API vaatii molemmat (A117).
      const missing = chosen.alku ? "loppu" : "alku";
      throw new FieldErrors({ [missing]: t("notes.bothDates") });
    }
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(chosen)) if (value) next.set(key, value);
    setSearch(next);
  }

  return (
    <details className={styles.panel} open={search.has("auto") || search.has("alku")}>
      <summary>{t("notes.filter")}</summary>
      <Form onSubmit={submit} submitLabel={t("notes.applyFilter")}>
        <FieldRow>
          <SelectField
            name="auto"
            label={t("notes.filterVehicle")}
            defaultValue={search.get("auto") ?? ""}
          >
            <option value="">{t("notes.allVehicles")}</option>
            <VehicleOptions vehicles={vehicles} />
          </SelectField>
          <TextField
            name="alku"
            type="date"
            label={t("notes.from")}
            defaultValue={search.get("alku")}
          />
          <TextField
            name="loppu"
            type="date"
            label={t("notes.to")}
            defaultValue={search.get("loppu")}
          />
        </FieldRow>
      </Form>
    </details>
  );
}

const VehicleOptions = ({ vehicles }: { vehicles: Vehicle[] }) =>
  vehicles.map((vehicle) => (
    <option key={vehicle.id} value={vehicle.id}>
      {vehicle.name}
    </option>
  ));

interface NoteFormProps {
  note?: Note | undefined;
  vehicles: Vehicle[];
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

function NoteForm({ note, vehicles, onSaved, onCancel }: NoteFormProps) {
  const { t } = useTranslation();
  const { noteMaxLength } = useSettings();
  const [search] = useSearchParams();
  const linked = note
    ? { vehicle: note.vehicle?.id, shift: note.shift?.id, date: note.date }
    : { vehicle: search.get("auto"), shift: search.get("vuoro"), date: search.get("paiva") };
  const deletedVehicle = note?.vehicle?.isDeleted ? note.vehicle : null;

  async function submit(values: Values) {
    const input: NoteInput = { content: values.text("content") };
    const vehicleId = values.optional("vehicleId");
    const shiftId = values.optional("shiftId");
    const date = values.optional("date");
    if (vehicleId) input.vehicleId = vehicleId;
    if (shiftId) input.shiftId = shiftId;
    if (date) input.date = date;
    await (note ? updateNote(note.id, input) : createNote(input));
    await onSaved();
  }

  return (
    <Editor className={styles.panel} title={t(note ? "notes.edit" : "notes.new")}>
      <Form onSubmit={submit} submitLabel={t("actions.save")} onCancel={onCancel}>
        <TextField
          name="content"
          label={t("fields.content")}
          rows={ROWS}
          defaultValue={note?.content}
          maxLength={noteMaxLength}
          required
        />
        <FieldRow>
          <SelectField
            name="vehicleId"
            label={t("notes.vehicle")}
            defaultValue={linked.vehicle ?? ""}
          >
            <option value="">{t("notes.noLink")}</option>
            <VehicleOptions vehicles={vehicles} />
            {deletedVehicle && (
              <option value={deletedVehicle.id}>
                {deletedVehicle.name} ({t("states.deleted")})
              </option>
            )}
          </SelectField>
          <TextField name="date" type="date" label={t("notes.date")} defaultValue={linked.date} />
        </FieldRow>
        <ShiftField note={note} selected={linked.shift ?? ""} around={search.get("vuoropaiva")} />
      </Form>
    </Editor>
  );
}

/** Vuorot valitun päivän ympäriltä, enintään kalenterihaun enimmäisväli (011 O6). */
function ShiftField({
  note,
  selected,
  around,
}: {
  note?: Note | undefined;
  selected: string;
  around: string | null;
}) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const { calendarMaxRangeDays } = useSettings();
  const load = () => {
    const middle = isDate(around) ? around : today();
    const from = addDays(middle, -Math.floor(calendarMaxRangeDays / 2));
    return getCalendar(from, addDays(from, calendarMaxRangeDays - 1));
  };
  const [calendar, setCalendar] = useState(load);
  const label = (startsAt: string, driver: string) =>
    `${formatDate(lang, startsAt, "dateTime")} – ${driver}`;
  return (
    <DataView content={calendar} onRetry={() => setCalendar(load())}>
      {({ shifts }) => (
        <SelectField name="shiftId" label={t("notes.shift")} defaultValue={selected}>
          <option value="">{t("notes.noLink")}</option>
          {note?.shift && !shifts.some((shift) => shift.id === note.shift?.id) && (
            <option value={note.shift.id}>
              {label(note.shift.startsAt, note.shift.driverName)}
            </option>
          )}
          {shifts.map((shift) => (
            <option key={shift.id} value={shift.id}>
              {label(shift.startsAt, shift.driver.name)}
            </option>
          ))}
        </SelectField>
      )}
    </DataView>
  );
}
