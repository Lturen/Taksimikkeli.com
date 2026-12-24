import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLoaderData, useRevalidator, type ClientLoaderFunctionArgs } from "react-router";
import { decideRideOrder, getRideOrder, type Decision } from "../../api/rideOrders";
import type { RideOrder } from "../../api/types";
import { adminLoader } from "../../auth/adminLoader";
import { Button } from "../../components/Button";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { DataView, Loading } from "../../components/DataView";
import { TextField } from "../../components/fields";
import type { Values } from "../../components/Form";
import { Alert, ErrorMessage, Notice } from "../../components/Message";
import { useSettings } from "../../components/SettingsContext";
import { Time } from "../../components/Time";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

/** Pelkkä avaaminen ei muuta tilausta (R13). */
export const clientLoader = ({ url, params }: ClientLoaderFunctionArgs) =>
  adminLoader({ url, superAdminOnly: true }, () => getRideOrder(params["id"] ?? ""));

export const HydrateFallback = Loading;

const MESSAGE_ROWS = 5;

/** Kyytitilauksen käsittely (009). Sähköpostin "Avaa tilaus" -linkki tulee tänne. */
export default function RideOrderAdmin() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  return (
    <>
      <p>
        <Link to="/hallinta/kyytitilaukset">{t("rideOrders.back")}</Link>
      </p>
      <h1>{t("rideOrders.one")}</h1>
      <DataView content={content}>
        {(order) => <OrderView key={order.id} loaded={order} />}
      </DataView>
    </>
  );
}

function OrderView({ loaded }: { loaded: RideOrder }) {
  const { t } = useTranslation();
  const { rideOrderMessageMaxLength } = useSettings();
  const revalidator = useRevalidator();
  const [result, setResult] = useState<{ rideOrder: RideOrder; emailSent: boolean } | null>(null);
  const [asking, setAsking] = useState<Decision | null>(null);
  const [error, setError] = useState<unknown>(null);
  const order = result?.rideOrder ?? loaded;

  async function decide(decision: Decision, values: Values) {
    setError(null);
    try {
      setResult(await decideRideOrder(order.id, decision, values.optional("message")));
    } catch (failure) {
      setError(failure);
      await revalidator.revalidate(); // toinen SuperAdmin on voinut ehtiä ensin (009 H15)
    }
  }

  return (
    <>
      <p>
        <span className={styles.tag}>{t(`rideOrderStatus.${order.status}`)}</span>
      </p>
      <ErrorMessage error={error} />
      {result && !result.emailSent && (
        <Alert>
          {t("rideOrders.emailFailed")} <a href={`tel:${order.phone}`}>{order.phone}</a>
        </Alert>
      )}
      {result?.emailSent && <Notice look="success">{t("rideOrders.emailSent")}</Notice>}
      {order.status === "New" && order.pickupTimePassed && (
        <Notice look="warning">{t("rideOrders.passedHelp")}</Notice>
      )}
      <Details order={order} />
      <div className={styles.actions}>
        {order.canAccept && (
          <Button look="primary" onClick={() => setAsking("accept")}>
            {t("rideOrders.accept")}
          </Button>
        )}
        {order.canReject && (
          <Button look="danger" onClick={() => setAsking("reject")}>
            {t("rideOrders.reject")}
          </Button>
        )}
      </div>
      {asking && (
        <ConfirmDialog
          title={t(`rideOrders.${asking}Question`)}
          confirmLabel={t(`rideOrders.${asking}`)}
          look={asking === "accept" ? "primary" : "danger"}
          onConfirm={(values) => decide(asking, values)}
          onClose={() => setAsking(null)}
        >
          <TextField
            name="message"
            label={t("fields.message")}
            hint={t("rideOrders.messageHint")}
            rows={MESSAGE_ROWS}
            maxLength={rideOrderMessageMaxLength}
          />
        </ConfirmDialog>
      )}
    </>
  );
}

function Details({ order }: { order: RideOrder }) {
  const { t } = useTranslation();
  const vehicle = order.requestedVehicle;
  return (
    <dl className={styles.details}>
      <dt>{t("fields.pickupTime")}</dt>
      <dd>
        <Time value={order.pickupTime} />
      </dd>
      <dt>{t("fields.pickupAddress")}</dt>
      <dd>{order.pickupAddress}</dd>
      <dt>{t("fields.destination")}</dt>
      <dd>{order.destination}</dd>
      <dt>{t("fields.passengers")}</dt>
      <dd>{order.passengers}</dd>
      <dt>{t("fields.vehicleId")}</dt>
      <dd>
        {vehicle
          ? `${vehicle.name} (${vehicle.taxiNumber})${vehicle.isDeleted ? ` – ${t("states.deleted")}` : ""}`
          : t("rideOrder.anyVehicle")}
      </dd>
      {order.details && (
        <>
          <dt>{t("fields.details")}</dt>
          <dd>{order.details}</dd>
        </>
      )}
      <dt>{t("fields.name")}</dt>
      <dd>{order.name}</dd>
      <dt>{t("fields.phone")}</dt>
      <dd>
        <a href={`tel:${order.phone}`}>{order.phone}</a>
      </dd>
      <dt>{t("fields.email")}</dt>
      <dd>
        <a href={`mailto:${order.email}`}>{order.email}</a>
      </dd>
      <dt>{t("rideOrders.language")}</dt>
      <dd>{t(`languages.${order.language}`)}</dd>
      <dt>{t("rideOrders.created")}</dt>
      <dd>
        <Time value={order.createdAt} />
      </dd>
      <dt>{t("rideOrders.consentAt")}</dt>
      <dd>
        <Time value={order.consentAt} />
      </dd>
      <dt>{t("rideOrders.device")}</dt>
      <dd>{order.device}</dd>
      <dt>{t("rideOrders.ip")}</dt>
      <dd>{order.ipAddress}</dd>
      {order.decidedAt && (
        <>
          <dt>{t("rideOrders.decided")}</dt>
          <dd>
            {order.decidedByName} · <Time value={order.decidedAt} />
          </dd>
        </>
      )}
      {order.message && (
        <>
          <dt>{t("rideOrders.sentMessage")}</dt>
          <dd>{order.message}</dd>
        </>
      )}
      {order.status !== "New" && (
        <>
          <dt>{t("rideOrders.emailStatus")}</dt>
          <dd>
            {order.responseSentAt ? (
              <Time value={order.responseSentAt} />
            ) : (
              t("rideOrders.emailNotSent")
            )}
          </dd>
        </>
      )}
    </dl>
  );
}
