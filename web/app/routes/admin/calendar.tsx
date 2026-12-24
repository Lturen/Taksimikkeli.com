import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLoaderData, useSearchParams, type ClientLoaderFunctionArgs } from "react-router";
import { createShift, deleteShift, getCalendar, updateShift } from "../../api/shifts";
import type { Calendar, OnDuty, Shift } from "../../api/types";
import { listUsers } from "../../api/users";
import { listOnDuty, listVehicles } from "../../api/vehicles";
import { adminLoader } from "../../auth/adminLoader";
import { useIsSuperAdmin } from "../../auth/SessionContext";
import { Button } from "../../components/Button";
import { DataView, Loading } from "../../components/DataView";
import { DayTimeline, shiftAnchor } from "../../components/DayTimeline";
import { DeleteButton } from "../../components/DeleteButton";
import { Editor } from "../../components/Editor";
import { SelectField, TextField } from "../../components/fields";
import { FieldRow, Form, type Values } from "../../components/Form";
import { Notice } from "../../components/Message";
import { NoteList } from "../../components/NoteList";
import { useSettings } from "../../components/SettingsContext";
import { Time } from "../../components/Time";
import { useEditor } from "../../components/useEditor";
import { useIsPhone } from "../../components/useIsPhone";
import { addDays, coversDay, fromInputs, isDate, today, toInputs, weekOf } from "../../i18n/dates";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

const DAY_PARAMETER = "paiva";

function chosenDay(search: URLSearchParams): string {
  const day = search.get(DAY_PARAMETER);
  return isDate(day) ? day : today();
}

/** Haetaan aina koko viikko, vaikka puhelin näyttää siitä yhden päivän (A102). */
export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url }, async () => {
    const week = weekOf(chosenDay(url.searchParams));
    const [calendar, onDuty] = await Promise.all([
      getCalendar(week[0] ?? "", week.at(-1) ?? ""),
      // Kalenteri näkyy, vaikka ajossa olevia ei saataisi haettua.
      listOnDuty().catch(() => null),
    ]);
    return { calendar, onDuty };
  });

export const HydrateFallback = Loading;

/** Vuorokalenteri (005) ja vuoroihin ja päiviin liitetyt muistiinpanot (011 O4). */
export default function CalendarPage() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  const [search, setSearch] = useSearchParams();
  const isSuperAdmin = useIsSuperAdmin();
  const isPhone = useIsPhone();
  const editor = useEditor<Shift>();
  const day = chosenDay(search);
  const week = weekOf(day);
  const step = isPhone ? 1 : 7;
  const go = (to: string) => setSearch({ [DAY_PARAMETER]: to });

  return (
    <>
      <div className={styles.top}>
        <h1>{t("admin.pages.calendar")}</h1>
        {isSuperAdmin && (
          <Button look="primary" onClick={() => editor.open("new")}>
            {t("calendar.add")}
          </Button>
        )}
      </div>
      {editor.target && (
        <ShiftForm
          key={editor.existing?.id ?? "new"}
          shift={editor.existing}
          day={day}
          onSaved={editor.saved}
          onCancel={editor.close}
        />
      )}
      <div className={styles.period}>
        <Button onClick={() => go(addDays(day, -step))}>{t("calendar.previous")}</Button>
        <strong>
          {isPhone ? (
            <Time value={day} style="day" />
          ) : (
            <>
              <Time value={week[0] ?? day} style="date" /> –{" "}
              <Time value={week.at(-1) ?? day} style="date" />
            </>
          )}
        </strong>
        <Button onClick={() => go(addDays(day, step))}>{t("calendar.next")}</Button>
        <Button onClick={() => setSearch({})}>{t("calendar.today")}</Button>
      </div>
      <DataView content={content}>
        {({ calendar, onDuty }) => (
          <>
            {onDuty && <OnDutySummary onDuty={onDuty} />}
            {calendar.shifts.length === 0 && <p>{t("calendar.empty")}</p>}
            <div className={styles.week}>
              {(isPhone ? [day] : week).map((date) => (
                <Day
                  key={date}
                  date={date}
                  calendar={calendar}
                  onDuty={onDuty}
                  onEdit={editor.open}
                />
              ))}
            </div>
          </>
        )}
      </DataView>
    </>
  );
}

/** Autot nyt ajossa ja huollossa (005 A15). */
function OnDutySummary({ onDuty }: { onDuty: OnDuty }) {
  const { t } = useTranslation();
  if (onDuty.onDuty.length === 0 && onDuty.inService.length === 0) return null;
  return (
    <Notice>
      {onDuty.onDuty.map((item) => (
        <p key={item.shiftId}>
          {t("calendar.onDuty", { vehicle: item.vehicle.name, driver: item.driverName })}{" "}
          <Time value={item.endsAt} />
        </p>
      ))}
      {onDuty.inService.length > 0 && (
        <p>
          {t("calendar.inService", { vehicles: onDuty.inService.map((v) => v.name).join(", ") })}
        </p>
      )}
    </Notice>
  );
}

interface DayProps {
  date: string;
  calendar: Calendar;
  onDuty: OnDuty | null;
  onEdit: (shift: Shift) => void;
}

function Day({ date, calendar, onDuty, onEdit }: DayProps) {
  const { t } = useTranslation();
  const shifts = calendar.shifts.filter((s) => coversDay(s.startsAt, s.endsAt, date));
  const isActive = (shift: Shift) =>
    onDuty?.onDuty.some((item) => item.shiftId === shift.id) ?? false;
  const notes = calendar.dayNotes.find((day) => day.date === date)?.notes ?? [];
  return (
    <section className={`${styles.day} ${date === today() ? styles.today : ""}`}>
      <h2>
        <Time value={date} style="day" />
      </h2>
      <DayTimeline date={date} shifts={shifts} isActive={isActive} />
      {shifts.map((shift) => (
        <ShiftCard
          key={shift.id}
          id={shiftAnchor(date, shift.id)}
          shift={shift}
          active={isActive(shift)}
          onEdit={() => onEdit(shift)}
        />
      ))}
      <NoteList notes={notes} className={styles.notes} />
      <Link className="muted" to={`/hallinta/muistiinpanot?uusi=1&paiva=${date}`}>
        {t("notes.write")}
      </Link>
    </section>
  );
}

/** Vuoro. Painikkeet tulevat API:n lipuista, ei selaimen kellosta (kielto 9). */
function ShiftCard({
  id,
  shift,
  active,
  onEdit,
}: {
  id: string;
  shift: Shift;
  active: boolean;
  onEdit: () => void;
}) {
  const { t } = useTranslation();
  const start = toInputs(shift.startsAt).date;
  const sameDay = start === toInputs(shift.endsAt).date;
  return (
    <article id={id} className={`${styles.shift} ${active ? styles.active : ""}`}>
      <h3>{shift.driver.name}</h3>
      <p>
        <Time value={shift.startsAt} style={sameDay ? "time" : "short"} /> –{" "}
        <Time value={shift.endsAt} style={sameDay ? "time" : "short"} />
      </p>
      <p>
        {shift.vehicle.name} ({shift.vehicle.taxiNumber})
        {shift.vehicle.isDeleted && ` – ${t("states.deleted")}`}
      </p>
      {active && <p className={styles.tag}>{t("calendar.active")}</p>}
      {shift.vehicleInService && (
        <p className={`${styles.tag} ${styles.warningTag}`}>{t("calendar.vehicleInService")}</p>
      )}
      {shift.info && <p>{shift.info}</p>}
      <p className="muted">{t("calendar.createdBy", { name: shift.createdByName })}</p>
      <NoteList notes={shift.notes} className={styles.notes} />
      <div className={styles.actions}>
        <Link
          className="muted"
          to={`/hallinta/muistiinpanot?uusi=1&vuoro=${shift.id}&vuoropaiva=${start}`}
        >
          {t("calendar.shiftNote")}
        </Link>
        {(shift.canEdit || shift.canEditEndOnly) && (
          <Button onClick={onEdit}>{t("actions.edit")}</Button>
        )}
        {shift.canDelete && (
          <DeleteButton
            question={t("calendar.deleteQuestion", { name: shift.driver.name })}
            onDelete={() => deleteShift(shift.id)}
          />
        )}
      </div>
    </article>
  );
}

interface ShiftFormProps {
  shift?: Shift | undefined;
  day: string;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

/** Vuoron lisäys ja muokkaus. Kesken olevasta vuorosta voi muuttaa vain päättymisajan (V9). */
function ShiftForm({ shift, day, onSaved, onCancel }: ShiftFormProps) {
  const { t } = useTranslation();
  const settings = useSettings();
  const load = () => Promise.all([listUsers(), listVehicles()]);
  const [options, setOptions] = useState(load);
  const endOnly = shift?.canEditEndOnly ?? false;
  const start = shift ? toInputs(shift.startsAt) : { date: day, time: "" };
  const end = shift ? toInputs(shift.endsAt) : { date: day, time: "" };

  async function submit(values: Values) {
    const endsAt = fromInputs(values.text("endDate"), values.text("endTime"));
    const info = endOnly ? shift?.info : values.optional("info");
    const input = {
      ...(shift && endOnly
        ? { driverId: shift.driver.id, vehicleId: shift.vehicle.id, startsAt: shift.startsAt }
        : {
            driverId: values.text("driverId"),
            vehicleId: values.text("vehicleId"),
            startsAt: fromInputs(values.text("startDate"), values.text("startTime")),
          }),
      endsAt,
      ...(info ? { info } : {}),
    };
    await (shift ? updateShift(shift.id, input) : createShift(input));
    await onSaved();
  }

  return (
    <Editor className={styles.panel} title={t(shift ? "calendar.edit" : "calendar.new")}>
      <DataView content={options} onRetry={() => setOptions(load())}>
        {([users, vehicles]) => (
          <Form onSubmit={submit} submitLabel={t("actions.save")} onCancel={onCancel}>
            {endOnly && <Notice>{t("calendar.endOnly")}</Notice>}
            <FieldRow>
              <SelectField
                name="driverId"
                label={t("fields.driverId")}
                defaultValue={shift?.driver.id}
                disabled={endOnly}
                required
              >
                <option value="">{t("form.choose")}</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                name="vehicleId"
                label={t("calendar.vehicle")}
                defaultValue={shift?.vehicle.id}
                disabled={endOnly}
                required
              >
                <option value="">{t("form.choose")}</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.name}
                    {vehicle.status === "InService" && ` (${t("vehicleStatus.InService")})`}
                  </option>
                ))}
              </SelectField>
            </FieldRow>
            <FieldRow>
              <TextField
                name="startDate"
                type="date"
                label={t("calendar.startDate")}
                defaultValue={start.date}
                disabled={endOnly}
                required
              />
              <TextField
                name="startTime"
                type="time"
                label={t("calendar.startTime")}
                defaultValue={start.time}
                disabled={endOnly}
                required
              />
              <TextField
                name="endDate"
                type="date"
                label={t("calendar.endDate")}
                defaultValue={end.date}
                required
              />
              <TextField
                name="endTime"
                type="time"
                label={t("calendar.endTime")}
                hint={t("calendar.maxHours", { hours: settings.shiftMaxHours })}
                defaultValue={end.time}
                required
              />
            </FieldRow>
            <TextField
              name="info"
              label={t("fields.info")}
              rows={3}
              defaultValue={shift?.info}
              maxLength={settings.shiftInfoMaxLength}
              disabled={endOnly}
            />
          </Form>
        )}
      </DataView>
    </Editor>
  );
}
