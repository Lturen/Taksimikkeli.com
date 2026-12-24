import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button, type ButtonLook } from "./Button";
import styles from "./ConfirmDialog.module.css";
import { Values } from "./Form";

interface Props {
  title: string;
  confirmLabel: string;
  look?: ButtonLook;
  onConfirm: (values: Values) => Promise<void>;
  onClose: () => void;
  children?: ReactNode;
}

/** Vahvistus ennen poistoa tai päätöstä (R13). Sulkeutuu, kun toiminto on valmis. */
export function ConfirmDialog(props: Props) {
  const { title, confirmLabel, look = "primary", onConfirm, onClose, children } = props;
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    await onConfirm(new Values(new FormData(event.currentTarget)));
    onClose();
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <form onSubmit={confirm}>
        <h2>{title}</h2>
        {children}
        <div className={styles.actions}>
          <Button type="submit" look={look} disabled={busy}>
            {confirmLabel}
          </Button>
          <Button onClick={onClose} disabled={busy}>
            {t("actions.cancel")}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
