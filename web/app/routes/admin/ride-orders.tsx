import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type ClientLoaderFunctionArgs } from "react-router";
import { listRideOrders } from "../../api/rideOrders";
import type { RideOrder } from "../../api/types";
import { adminLoader } from "../../auth/adminLoader";
import { DataView, Loading } from "../../components/DataView";
import { Time } from "../../components/Time";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const clientLoader = ({ url }: ClientLoaderFunctionArgs) =>
  adminLoader({ url, superAdminOnly: true }, listRideOrders);

export const HydrateFallback = Loading;

/** Kyytitilaukset API:n järjestyksessä: uudet ensin, sitten käsitellyt (009 O8). */
export default function RideOrders() {
  const { content } = useLoaderData<typeof clientLoader>();
  const { t } = useTranslation();
  return (
    <>
      <h1>{t("admin.pages.rideOrders")}</h1>
      <DataView content={content}>
        {(orders) => {
          const fresh = orders.filter((order) => order.status === "New");
          const handled = orders.filter((order) => order.status !== "New");
          return (
            <>
              {fresh.length === 0 ? <p>{t("rideOrders.empty")}</p> : <OrderList orders={fresh} />}
              {handled.length > 0 && (
                <>
                  <h2>{t("rideOrders.handled")}</h2>
                  <OrderList orders={handled} />
                </>
              )}
            </>
          );
        }}
      </DataView>
    </>
  );
}

function OrderList({ orders }: { orders: RideOrder[] }) {
  const { t } = useTranslation();
  return (
    <ul className={styles.list}>
      {orders.map((order) => (
        <li key={order.id} className={styles.item}>
          <h3>
            <Link to={`/hallinta/kyytitilaukset/${order.id}`}>{order.name}</Link>
          </h3>
          <p>
            <Time value={order.pickupTime} />,{" "}
            {t("rideOrders.passengers", { count: order.passengers })}
          </p>
          <p>
            {order.pickupAddress} → {order.destination}
          </p>
          <span className={styles.tag}>{t(`rideOrderStatus.${order.status}`)}</span>
          {order.status === "New" && order.pickupTimePassed && (
            <span className={`${styles.tag} ${styles.warningTag}`}>{t("rideOrders.passed")}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
