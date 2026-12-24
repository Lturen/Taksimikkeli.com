import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFieldError } from "./Form";
import styles from "./Form.module.css";

/** Merkkimäärä näytetään, kun raja lähestyy (ui.md, Saavutettavuus). */
const COUNTER_THRESHOLD = 0.8;

interface FieldProps {
  name: string;
  label: string;
  hint?: string | undefined;
  required?: boolean;
  disabled?: boolean;
}

/** Yhteinen osa: otsikko, ohje ja virhe kentän vieressä. */
function useField({ name, label, hint, required }: FieldProps) {
  const id = useId();
  const error = useFieldError(name);
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return {
    input: {
      id,
      name,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy || undefined,
    },
    label: (
      <label htmlFor={id} className={required ? styles.required : undefined}>
        {label}
      </label>
    ),
    notes: (
      <>
        {hint && !error && (
          <span id={`${id}-hint`} className={styles.hint}>
            {hint}
          </span>
        )}
        {error && (
          <span id={`${id}-error`} className={styles.error} role="alert">
            {error}
          </span>
        )}
      </>
    ),
  };
}

export interface TextFieldProps extends FieldProps {
  type?: "text" | "email" | "tel" | "password" | "date" | "time" | "number";
  defaultValue?: string | number | null | undefined;
  maxLength?: number;
  min?: number;
  max?: number;
  /** Rivimäärä tekee kentästä monirivisen. */
  rows?: number;
  autoComplete?: string;
}

export function TextField(props: TextFieldProps) {
  const { type = "text", defaultValue, maxLength, min, max, rows, autoComplete } = props;
  const { t } = useTranslation();
  const field = useField(props);
  const initial = String(defaultValue ?? "");
  const [length, setLength] = useState(initial.length);
  const common = {
    ...field.input,
    required: props.required,
    disabled: props.disabled,
    autoComplete,
    defaultValue: initial,
    onChange: (event: { target: { value: string } }) => setLength(event.target.value.length),
  };
  return (
    <div className={styles.field}>
      {field.label}
      {rows ? (
        <textarea {...common} rows={rows} />
      ) : (
        <input {...common} type={type} min={min} max={max} />
      )}
      {field.notes}
      {maxLength && length > maxLength * COUNTER_THRESHOLD && (
        <span className={length > maxLength ? styles.error : styles.hint}>
          {t("form.counter", { length, max: maxLength })}
        </span>
      )}
    </div>
  );
}

export function SelectField({
  defaultValue,
  children,
  ...props
}: FieldProps & { defaultValue?: string | undefined; children: ReactNode }) {
  const field = useField(props);
  return (
    <div className={styles.field}>
      {field.label}
      <select
        {...field.input}
        required={props.required}
        disabled={props.disabled}
        defaultValue={defaultValue ?? ""}
      >
        {children}
      </select>
      {field.notes}
    </div>
  );
}

export function CheckboxField({
  defaultChecked,
  children,
  ...props
}: Omit<FieldProps, "label"> & { defaultChecked?: boolean; children: ReactNode }) {
  const field = useField({ ...props, label: "" });
  return (
    <div className={styles.field}>
      <div className={styles.checkbox}>
        <input
          {...field.input}
          type="checkbox"
          required={props.required}
          disabled={props.disabled}
          defaultChecked={defaultChecked}
        />
        <label htmlFor={field.input.id}>{children}</label>
      </div>
      {field.notes}
    </div>
  );
}
