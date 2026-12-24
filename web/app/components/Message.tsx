import type { ReactNode } from "react";
import { useErrorText } from "./errors";
import styles from "./Message.module.css";

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className={`${styles.box} ${styles.error}`}>
      {children}
    </div>
  );
}

/** API:n virhe käännettynä. Ei näytä mitään ilman virhettä. */
export function ErrorMessage({ error }: { error: unknown }) {
  const text = useErrorText();
  return error ? <Alert>{text(error)}</Alert> : null;
}

export function Notice({
  look = "info",
  children,
}: {
  look?: "info" | "success" | "warning";
  children: ReactNode;
}) {
  return <div className={`${styles.box} ${styles[look]}`}>{children}</div>;
}
