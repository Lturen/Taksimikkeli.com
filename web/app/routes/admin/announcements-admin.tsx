import { useTranslation } from "react-i18next";
import { useLoaderData, type ClientLoaderFunctionArgs } from "react-router";
import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
  updateAnnouncement,
} from "../../api/announcements";
import type { Announcement } from "../../api/types";
import { adminLoader } from "../../auth/adminLoader";
import { Button } from "../../components/Button";
import { DataView, Loading } from "../../components/DataView";
import { DeleteButton } from "../../components/DeleteButton";
import { Editor } from "../../components/Editor";
import { FieldErrors } from "../../components/errors";
import { TextField } from "../../components/fields";
import { FieldRow, Form, type Values } from "../../components/Form";
import { LocalizedFields, localizedValue } from "../../components/LocalizedFields";
import { useSettings } from "../../components/SettingsContext";
import { Paragraphs } from "../../components/Text";
import { Time } from "../../components/Time";
import { useEditor } from "../../components/useEditor";
import { fromInputs, nowInputs, toInputs } from "../../i18n/dates";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url, superAdminOnly: true }, listAnnouncements);

export const HydrateFallback = Loading;

const CONTENT_ROWS = 5;

/** Ilmoitusten hallinta (008). Tila tulee API:sta (kielto 9). */
export default function AnnouncementsAdmin() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  const editor = useEditor<Announcement>();
  return (
    <>
      <div className={styles.top}>
        <h1>{t("admin.pages.announcements")}</h1>
        <Button look="primary" onClick={() => editor.open("new")}>
          {t("announcements.add")}
        </Button>
      </div>
      {editor.target && (
        <AnnouncementForm
          key={editor.existing?.id ?? "new"}
          announcement={editor.existing}
          onSaved={editor.saved}
          onCancel={editor.close}
        />
      )}
      <DataView content={content}>
        {(items) =>
          items.length === 0 ? (
            <p>{t("announcements.empty")}</p>
          ) : (
            <ul className={styles.list}>
              {items.map((item) => (
                <li key={item.id} className={styles.item}>
                  <h2>{item.title.fi}</h2>
                  {!item.title.en && <p className="muted">{t("form.noEnglish")}</p>}
                  <Paragraphs text={item.content.fi} />
                  <span
                    className={`${styles.tag} ${item.status === "Active" ? "" : styles.warningTag}`}
                  >
                    {t(`announcementStatus.${item.status}`)}
                  </span>
                  <p>
                    <Time value={item.visibleFrom} /> –{" "}
                    {item.visibleUntil ? (
                      <Time value={item.visibleUntil} />
                    ) : (
                      t("announcements.untilDeleted")
                    )}
                  </p>
                  <p className="muted">{item.authorName}</p>
                  <div className={styles.actions}>
                    <Button onClick={() => editor.open(item)}>{t("actions.edit")}</Button>
                    <DeleteButton
                      question={t("announcements.deleteQuestion", { title: item.title.fi })}
                      onDelete={() => deleteAnnouncement(item.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </DataView>
    </>
  );
}

interface FormProps {
  announcement?: Announcement | undefined;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

function AnnouncementForm({ announcement, onSaved, onCancel }: FormProps) {
  const { t } = useTranslation();
  const settings = useSettings();
  const from = announcement ? toInputs(announcement.visibleFrom) : nowInputs();
  const until = toInputs(announcement?.visibleUntil);

  async function submit(values: Values) {
    const untilDate = values.optional("untilDate");
    const untilTime = values.optional("untilTime");
    if (Boolean(untilDate) !== Boolean(untilTime)) {
      const missing = untilDate ? "untilTime" : "untilDate";
      throw new FieldErrors({ [missing]: t("announcements.bothUntil") });
    }
    const input = {
      title: localizedValue(values, "title"),
      content: localizedValue(values, "content"),
      visibleFrom: fromInputs(values.text("fromDate"), values.text("fromTime")),
      visibleUntil: untilDate && untilTime ? fromInputs(untilDate, untilTime) : null,
    };
    await (announcement ? updateAnnouncement(announcement.id, input) : createAnnouncement(input));
    await onSaved();
  }

  return (
    <Editor
      className={styles.panel}
      title={announcement ? announcement.title.fi : t("announcements.new")}
    >
      <Form onSubmit={submit} submitLabel={t("actions.save")} onCancel={onCancel}>
        <LocalizedFields
          name="title"
          value={announcement?.title}
          maxLength={settings.announcementTitleMaxLength}
        />
        <LocalizedFields
          name="content"
          value={announcement?.content}
          rows={CONTENT_ROWS}
          maxLength={settings.announcementContentMaxLength}
        />
        <FieldRow>
          <TextField
            name="fromDate"
            type="date"
            label={t("announcements.fromDate")}
            defaultValue={from.date}
            required
          />
          <TextField
            name="fromTime"
            type="time"
            label={t("announcements.fromTime")}
            defaultValue={from.time}
            required
          />
        </FieldRow>
        <FieldRow>
          <TextField
            name="untilDate"
            type="date"
            label={t("announcements.untilDate")}
            hint={t("announcements.untilHint")}
            defaultValue={until.date}
          />
          <TextField
            name="untilTime"
            type="time"
            label={t("announcements.untilTime")}
            defaultValue={until.time}
          />
        </FieldRow>
      </Form>
    </Editor>
  );
}
