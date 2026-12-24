import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";
import { FieldErrors, fieldOf, useErrorText } from "./errors";
import styles from "./Form.module.css";
import { Alert } from "./Message";

const ErrorsContext = createContext<Record<string, string>>({});
/** Kentän virhe tai `undefined`. */
export const useFieldError = (name: string): string | undefined => useContext(ErrorsContext)[name];

/** Lomakkeen arvot kentän nimellä. */
export class Values {
  constructor(private readonly data: FormData) {}
  text = (name: string): string => String(this.data.get(name) ?? "");
  optional = (name: string): string | undefined => this.text(name).trim() || undefined;
  checked = (name: string): boolean => this.data.has(name);
  number = (name: string): number => Number(this.text(name));
}

interface Props {
  onSubmit: (values: Values) => Promise<void>;
  submitLabel: string;
  busyLabel?: string;
  onCancel?: () => void;
  children: ReactNode;
}

/** Tyhjät pakolliset kentät käyttäjän avuksi; palvelin tarkistaa ne aina uudelleen (kielto 1). */
function missingFields(form: HTMLFormElement): string[] {
  return [...form.elements]
    .filter(
      (e) =>
        e instanceof HTMLInputElement ||
        e instanceof HTMLTextAreaElement ||
        e instanceof HTMLSelectElement,
    )
    .filter((e) => e.required && !e.disabled)
    .filter((e) => (e.type === "checkbox" ? !(e as HTMLInputElement).checked : !e.value.trim()))
    .map((e) => e.name);
}

/**
 * Lomake: lähetys kerran kerrallaan ja virhe sen kentän vieressä, jota se koskee. Kentät säilyvät
 * virheen jälkeen. Selaimen omia ilmoituksia ei käytetä, koska niiden kieli ei ole sivun kieli.
 */
export function Form({ onSubmit, submitLabel, busyLabel, onCancel, children }: Props) {
  const { t } = useTranslation();
  const errorText = useErrorText();
  const ref = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Palvelimen piirtämää lomaketta ei voi lähettää ennen kuin JavaScript on valmis: selain lähettäisi
  // sen itse, ja henkilötiedot päätyisivät osoitteeseen ja palvelimen lokiin (kiellot 2 ja 5).
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
  }, [errors]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (busy) return;
    setError(null);
    const missing = missingFields(form);
    setErrors(Object.fromEntries(missing.map((name) => [name, t("fieldErrors.required")])));
    if (missing.length > 0) return;

    setBusy(true);
    try {
      await onSubmit(new Values(new FormData(form)));
    } catch (failure) {
      const field = fieldOf(failure);
      if (failure instanceof FieldErrors) setErrors(failure.fields);
      else if (field && form.elements.namedItem(field)) setErrors({ [field]: errorText(failure) });
      else setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form ref={ref} className={styles.form} method="post" onSubmit={submit} noValidate>
      <ErrorsContext value={errors}>{children}</ErrorsContext>
      {error && <Alert>{error}</Alert>}
      <div className={styles.actions}>
        <Button type="submit" look="primary" disabled={busy || !ready}>
          {busy ? (busyLabel ?? submitLabel) : submitLabel}
        </Button>
        {onCancel && <Button onClick={onCancel}>{t("actions.cancel")}</Button>}
      </div>
    </form>
  );
}

/** Kentät vierekkäin, kun tila riittää. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
