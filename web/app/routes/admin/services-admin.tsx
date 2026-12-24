import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData, type ClientLoaderFunctionArgs } from "react-router";
import {
  createService,
  deleteService,
  listServices,
  reorderServices,
  updateService,
  type ServiceInput,
} from "../../api/services";
import type { Service } from "../../api/types";
import { adminLoader } from "../../auth/adminLoader";
import { Button } from "../../components/Button";
import { DataView, Loading } from "../../components/DataView";
import { DeleteButton } from "../../components/DeleteButton";
import { Editor } from "../../components/Editor";
import { CheckboxField } from "../../components/fields";
import { Form, type Values } from "../../components/Form";
import { ImageFields, NO_IMAGE_CHANGE } from "../../components/ImageFields";
import { LocalizedFields, localizedValue } from "../../components/LocalizedFields";
import { ErrorMessage } from "../../components/Message";
import { useSettings } from "../../components/SettingsContext";
import { Paragraphs } from "../../components/Text";
import { useAction } from "../../components/useAction";
import { useEditor } from "../../components/useEditor";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url, superAdminOnly: true }, listServices);

export const HydrateFallback = Loading;

const DESCRIPTION_ROWS = 8;

/** Koko järjestys, kun kohta `index` vaihtaa paikkaa kohdan `target` kanssa (007 A7). */
function swapped(services: Service[], index: number, target: number): string[] {
  const ids = services.map((service) => service.id);
  const [moved] = ids.splice(index, 1);
  if (moved) ids.splice(target, 0, moved);
  return ids;
}

/** Palveluiden hallinta (007). */
export default function ServicesAdmin() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  const editor = useEditor<Service>();
  const { run, error, busy } = useAction();
  return (
    <>
      <div className={styles.top}>
        <h1>{t("admin.pages.services")}</h1>
        <Button look="primary" onClick={() => editor.open("new")}>
          {t("servicesAdmin.add")}
        </Button>
      </div>
      {editor.target && (
        <ServiceForm
          key={editor.existing?.id ?? "new"}
          service={editor.existing}
          onSaved={editor.saved}
          onCancel={editor.close}
        />
      )}
      <ErrorMessage error={error} />
      <DataView content={content}>
        {(services) => {
          const move = (index: number, target: number) =>
            void run(() => reorderServices(swapped(services, index, target)));
          return services.length === 0 ? (
            <p>{t("servicesAdmin.empty")}</p>
          ) : (
            <ol className={styles.list}>
              {services.map((service, index) => (
                <li key={service.id} className={styles.item}>
                  <h2>{service.title.fi}</h2>
                  {!service.title.en && <p className="muted">{t("form.noEnglish")}</p>}
                  <Paragraphs text={service.description.fi} />
                  <span className={`${styles.tag} ${service.visible ? "" : styles.warningTag}`}>
                    {t(service.visible ? "servicesAdmin.visible" : "servicesAdmin.hidden")}
                  </span>
                  <div className={styles.actions}>
                    <Button disabled={busy || index === 0} onClick={() => move(index, index - 1)}>
                      {t("servicesAdmin.up")}
                    </Button>
                    <Button
                      disabled={busy || index === services.length - 1}
                      onClick={() => move(index, index + 1)}
                    >
                      {t("servicesAdmin.down")}
                    </Button>
                    <Button onClick={() => editor.open(service)}>{t("actions.edit")}</Button>
                    <DeleteButton
                      question={t("servicesAdmin.deleteQuestion", { title: service.title.fi })}
                      onDelete={() => deleteService(service.id)}
                    />
                  </div>
                </li>
              ))}
            </ol>
          );
        }}
      </DataView>
    </>
  );
}

interface FormProps {
  service?: Service | undefined;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

function ServiceForm({ service, onSaved, onCancel }: FormProps) {
  const { t } = useTranslation();
  const settings = useSettings();
  const [image, setImage] = useState(NO_IMAGE_CHANGE);

  async function submit(values: Values) {
    const imageAlt = localizedValue(values, "imageAlt");
    const input: ServiceInput = {
      title: localizedValue(values, "title"),
      description: localizedValue(values, "description"),
      visible: values.checked("visible"),
      ...(imageAlt.fi.trim() || imageAlt.en ? { imageAlt } : {}),
      ...(image.remove ? { removeImage: true } : {}),
    };
    await (service
      ? updateService(service.id, input, image.file)
      : createService(input, image.file));
    await onSaved();
  }

  return (
    <Editor className={styles.panel} title={service ? service.title.fi : t("servicesAdmin.new")}>
      <Form onSubmit={submit} submitLabel={t("actions.save")} onCancel={onCancel}>
        <LocalizedFields
          name="title"
          value={service?.title}
          maxLength={settings.serviceTitleMaxLength}
        />
        <LocalizedFields
          name="description"
          value={service?.description}
          rows={DESCRIPTION_ROWS}
          maxLength={settings.serviceDescriptionMaxLength}
        />
        <ImageFields
          currentUrl={service?.image?.url}
          choice={image}
          onChange={setImage}
          altFields={(disabled) => (
            <LocalizedFields
              name="imageAlt"
              value={service?.image?.alt}
              maxLength={settings.imageAltMaxLength}
              disabled={disabled}
              required={false}
            />
          )}
        />
        <CheckboxField name="visible" defaultChecked={service?.visible ?? true}>
          {t("servicesAdmin.showOnSite")}
        </CheckboxField>
      </Form>
    </Editor>
  );
}
