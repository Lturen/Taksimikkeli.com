import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type ClientLoaderFunctionArgs } from "react-router";
import type { Vehicle } from "../../api/types";
import {
  createVehicle,
  deleteVehicle,
  listVehicles,
  setVehicleStatus,
  updateVehicle,
  type VehicleInput,
} from "../../api/vehicles";
import { adminLoader } from "../../auth/adminLoader";
import { useIsSuperAdmin } from "../../auth/SessionContext";
import { Button } from "../../components/Button";
import { DataView, Loading } from "../../components/DataView";
import { DeleteButton } from "../../components/DeleteButton";
import { Editor } from "../../components/Editor";
import { TextField } from "../../components/fields";
import { FieldRow, Form, type Values } from "../../components/Form";
import { ImageFields, NO_IMAGE_CHANGE } from "../../components/ImageFields";
import { LocalizedFields, localizedValue } from "../../components/LocalizedFields";
import { ErrorMessage } from "../../components/Message";
import { NoteList } from "../../components/NoteList";
import { useSettings } from "../../components/SettingsContext";
import { useAction } from "../../components/useAction";
import { useEditor } from "../../components/useEditor";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url }, listVehicles);

export const HydrateFallback = Loading;

/** Autot (004) ja niihin liitetyt muistiinpanot (011 O4). Muutokset vain SuperAdminille (C1). */
export default function Vehicles() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  const isSuperAdmin = useIsSuperAdmin();
  const editor = useEditor<Vehicle>();
  return (
    <>
      <div className={styles.top}>
        <h1>{t("admin.pages.vehicles")}</h1>
        {isSuperAdmin && (
          <Button look="primary" onClick={() => editor.open("new")}>
            {t("vehicles.add")}
          </Button>
        )}
      </div>
      {editor.target && (
        <VehicleForm
          key={editor.existing?.id ?? "new"}
          vehicle={editor.existing}
          onSaved={editor.saved}
          onCancel={editor.close}
        />
      )}
      <DataView content={content}>
        {(vehicles) =>
          vehicles.length === 0 ? (
            <p>{t("vehicles.empty")}</p>
          ) : (
            <ul className={styles.list}>
              {vehicles.map((vehicle) => (
                <VehicleItem
                  key={vehicle.id}
                  vehicle={vehicle}
                  onEdit={isSuperAdmin ? () => editor.open(vehicle) : undefined}
                />
              ))}
            </ul>
          )
        }
      </DataView>
    </>
  );
}

function VehicleItem({ vehicle, onEdit }: { vehicle: Vehicle; onEdit?: (() => void) | undefined }) {
  const { t } = useTranslation();
  const { run, error, busy } = useAction();
  const inService = vehicle.status === "InService";
  return (
    <li className={styles.item}>
      {vehicle.image && (
        <img
          className={styles.thumbnail}
          src={vehicle.image.url}
          width={vehicle.image.width}
          height={vehicle.image.height}
          alt={vehicle.image.alt?.fi ?? ""}
          loading="lazy"
        />
      )}
      <h2>{vehicle.name}</h2>
      <p>
        {t("vehicles.info", {
          registration: vehicle.registrationNumber,
          number: vehicle.taxiNumber,
          seats: vehicle.seats,
        })}
      </p>
      <span className={`${styles.tag} ${inService ? styles.warningTag : ""}`}>
        {t(`vehicleStatus.${vehicle.status}`)}
      </span>
      <NoteList notes={vehicle.notes} className={styles.notes} />
      <div className={styles.actions}>
        <Link to={`/hallinta/muistiinpanot?uusi=1&auto=${vehicle.id}`}>{t("notes.write")}</Link>
        {onEdit && (
          <>
            <Button onClick={onEdit}>{t("actions.edit")}</Button>
            <Button
              disabled={busy}
              onClick={() =>
                void run(() => setVehicleStatus(vehicle.id, inService ? "InUse" : "InService"))
              }
            >
              {t(inService ? "vehicles.toUse" : "vehicles.toService")}
            </Button>
            <DeleteButton
              question={t("vehicles.deleteQuestion", { name: vehicle.name })}
              onDelete={() => deleteVehicle(vehicle.id)}
            />
          </>
        )}
      </div>
      <ErrorMessage error={error} />
    </li>
  );
}

interface FormProps {
  vehicle?: Vehicle | undefined;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

function VehicleForm({ vehicle, onSaved, onCancel }: FormProps) {
  const { t } = useTranslation();
  const settings = useSettings();
  const [image, setImage] = useState(NO_IMAGE_CHANGE);

  async function submit(values: Values) {
    const imageAlt = localizedValue(values, "imageAlt");
    const input: VehicleInput = {
      name: values.text("name"),
      registrationNumber: values.text("registrationNumber"),
      taxiNumber: values.text("taxiNumber"),
      seats: values.number("seats"),
      ...(imageAlt.fi.trim() || imageAlt.en ? { imageAlt } : {}),
      ...(image.remove ? { removeImage: true } : {}),
    };
    await (vehicle
      ? updateVehicle(vehicle.id, input, image.file)
      : createVehicle(input, image.file));
    await onSaved();
  }

  return (
    <Editor className={styles.panel} title={vehicle ? vehicle.name : t("vehicles.new")}>
      <Form onSubmit={submit} submitLabel={t("actions.save")} onCancel={onCancel}>
        <TextField
          name="name"
          label={t("fields.name")}
          defaultValue={vehicle?.name}
          maxLength={settings.vehicleNameMaxLength}
          required
        />
        <FieldRow>
          <TextField
            name="registrationNumber"
            label={t("fields.registrationNumber")}
            defaultValue={vehicle?.registrationNumber}
            maxLength={settings.registrationNumberMaxLength}
            required
          />
          <TextField
            name="taxiNumber"
            label={t("fields.taxiNumber")}
            defaultValue={vehicle?.taxiNumber}
            maxLength={settings.taxiNumberMaxLength}
            required
          />
          <TextField
            name="seats"
            type="number"
            label={t("fields.seats")}
            defaultValue={vehicle?.seats}
            min={1}
            max={settings.maxSeats}
            required
          />
        </FieldRow>
        <ImageFields
          currentUrl={vehicle?.image?.url}
          choice={image}
          onChange={setImage}
          altFields={(disabled) => (
            <LocalizedFields
              name="imageAlt"
              value={vehicle?.image?.alt}
              maxLength={settings.imageAltMaxLength}
              disabled={disabled}
              required={false}
            />
          )}
        />
        <p className="muted">{t("vehicles.imagePublic")}</p>
      </Form>
    </Editor>
  );
}
