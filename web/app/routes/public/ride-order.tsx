import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type MetaFunction } from "react-router";
import { sendRideOrder } from "../../api/rideOrders";
import { fetchRideOrderOptions, fetchSettings } from "../../api/site";
import type { RideOrderOptions, Settings } from "../../api/types";
import { CallButton } from "../../components/CallButton";
import { CheckboxField, SelectField, TextField } from "../../components/fields";
import { FieldRow, Form, type Values } from "../../components/Form";
import { Notice } from "../../components/Message";
import { SettingsContext } from "../../components/SettingsContext";
import { translator } from "../../i18n";
import { fromInputs } from "../../i18n/dates";
import { languageOfPath, localPath, useLanguage } from "../../i18n/language";
import { configOf, pageMeta } from "../../seo/pageMeta";
import { COMPANY } from "../../seo/structuredData";
import styles from "./article.module.css";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

export async function loader() {
  const [options, settings] = await Promise.all([fetchRideOrderOptions(), fetchSettings()]);
  return { options, settings };
}

export const meta: MetaFunction<typeof loader> = ({ matches, location }) => {
  const lang = languageOfPath(location.pathname);
  const t = translator(lang);
  return pageMeta(configOf(matches), {
    lang,
    path: "/tilaa-kyyti",
    title: t("rideOrder.metaTitle"),
    description: t("rideOrder.metaDescription"),
  });
};

/** Kyytitilauslomake (009). */
export default function RideOrderPage() {
  const { options, settings } = useLoaderData<typeof loader>();
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  return (
    <SettingsContext value={settings}>
      <div className={`container ${styles.article}`}>
        <h1>{t("rideOrder.title")}</h1>
        {sent ? (
          <Receipt />
        ) : (
          <>
            <Instructions settings={settings} />
            {options.canOrder && (
              <div className={styles.orderForm}>
                <OrderForm options={options} onSent={() => setSent(true)} />
              </div>
            )}
          </>
        )}
      </div>
    </SettingsContext>
  );
}

function Instructions({ settings }: { settings: Settings }) {
  const { t } = useTranslation();
  const { options } = useLoaderData<typeof loader>();
  return (
    <>
      <Notice>
        <p>
          {t("rideOrder.kela")} <a href={COMPANY.kelaPhone.href}>{COMPANY.kelaPhone.text}</a>.
        </p>
      </Notice>
      {options.canOrder ? (
        <p>
          {t("rideOrder.confirmation", {
            hours: settings.pickupMinHoursAhead,
            months: settings.pickupMaxMonthsAhead,
          })}
        </p>
      ) : (
        <Notice look="warning">{t("rideOrder.noVehicles")}</Notice>
      )}
      <p>{t("rideOrder.urgent")}</p>
      <p>
        <CallButton />
      </p>
    </>
  );
}

function Receipt() {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1}>
      <Notice look="success">
        <h2>{t("rideOrder.sentTitle")}</h2>
        <p>{t("rideOrder.sentText")}</p>
      </Notice>
      <CallButton />
    </div>
  );
}

function OrderForm({ options, onSent }: { options: RideOrderOptions; onSent: () => void }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const { settings } = useLoaderData<typeof loader>();

  async function submit(values: Values) {
    const vehicleId = values.optional("vehicleId");
    const details = values.optional("details");
    await sendRideOrder({
      name: values.text("name"),
      phone: values.text("phone"),
      email: values.text("email"),
      pickupAddress: values.text("pickupAddress"),
      destination: values.text("destination"),
      pickupTime: fromInputs(values.text("pickupDate"), values.text("pickupClock")),
      passengers: values.number("passengers"),
      ...(vehicleId ? { vehicleId } : {}),
      ...(details ? { details } : {}),
      consent: values.checked("consent"),
      language: lang,
    });
    onSent();
  }

  return (
    <Form onSubmit={submit} submitLabel={t("rideOrder.send")} busyLabel={t("rideOrder.sending")}>
      <TextField
        name="name"
        label={t("fields.name")}
        autoComplete="name"
        maxLength={settings.rideOrderNameMaxLength}
        required
      />
      <FieldRow>
        <TextField
          name="phone"
          type="tel"
          label={t("fields.phone")}
          autoComplete="tel"
          maxLength={settings.rideOrderPhoneMaxLength}
          required
        />
        <TextField
          name="email"
          type="email"
          label={t("fields.email")}
          hint={t("rideOrder.emailHint")}
          autoComplete="email"
          maxLength={settings.emailMaxLength}
          required
        />
      </FieldRow>
      <TextField
        name="pickupAddress"
        label={t("fields.pickupAddress")}
        autoComplete="street-address"
        maxLength={settings.rideOrderAddressMaxLength}
        required
      />
      <TextField
        name="destination"
        label={t("fields.destination")}
        maxLength={settings.rideOrderAddressMaxLength}
        required
      />
      <FieldRow>
        <TextField name="pickupDate" type="date" label={t("rideOrder.date")} required />
        <TextField
          name="pickupClock"
          type="time"
          label={t("rideOrder.time")}
          hint={t("rideOrder.timeHint")}
          required
        />
        <TextField
          name="passengers"
          type="number"
          label={t("fields.passengers")}
          hint={t("rideOrder.passengersHint", { max: options.maxPassengers })}
          defaultValue={1}
          min={1}
          max={options.maxPassengers}
          required
        />
      </FieldRow>
      <SelectField name="vehicleId" label={t("fields.vehicleId")}>
        <option value="">{t("rideOrder.anyVehicle")}</option>
        {options.vehicles.map((vehicle) => (
          <option key={vehicle.id} value={vehicle.id}>
            {t("rideOrder.vehicle", {
              name: vehicle.name,
              seats: vehicle.seats,
              number: vehicle.taxiNumber,
            })}
          </option>
        ))}
      </SelectField>
      <TextField
        name="details"
        label={t("fields.details")}
        rows={4}
        maxLength={settings.rideOrderDetailsMaxLength}
      />
      <CheckboxField name="consent" required>
        {t("rideOrder.consent")}{" "}
        <Link to={localPath(lang, "/tietosuoja")} target="_blank">
          {t("rideOrder.consentLink")}
        </Link>
      </CheckboxField>
    </Form>
  );
}
