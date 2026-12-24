import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFieldError } from "./Form";
import styles from "./Form.module.css";
import { useSettings } from "./SettingsContext";

export interface ImageChoice {
  file: File | null;
  remove: boolean;
}

interface Props {
  /** Tallennetun kuvan osoite, jos kuva on. */
  currentUrl?: string | undefined;
  choice: ImageChoice;
  onChange: (choice: ImageChoice) => void;
  /** Kuvatekstin kentät: käytössä vasta, kun kuva on (B9). */
  altFields: (disabled: boolean) => ReactNode;
}

export const NO_IMAGE_CHANGE: ImageChoice = { file: null, remove: false };
const BYTES_IN_MEGABYTE = 1024 * 1024;

/** Kuvan valinta, vaihto ja poisto (006 O4). */
export function ImageFields({ currentUrl, choice, onChange, altFields }: Props) {
  const { t } = useTranslation();
  const { imageMaxBytes } = useSettings();
  const id = useId();
  const error = useFieldError("image");
  const keepsCurrent = Boolean(currentUrl) && !choice.remove;
  return (
    <>
      <div className={styles.field}>
        <label htmlFor={id}>{t("image.label")}</label>
        {currentUrl && !choice.file && !choice.remove && (
          <img className={styles.preview} src={currentUrl} alt="" />
        )}
        <input
          id={id}
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-invalid={error ? true : undefined}
          onChange={(event) => onChange({ ...choice, file: event.target.files?.[0] ?? null })}
        />
        {error ? (
          <span className={styles.error} role="alert">
            {error}
          </span>
        ) : (
          <span className={styles.hint}>
            {t("image.hint", { max: Math.floor(imageMaxBytes / BYTES_IN_MEGABYTE) })}
          </span>
        )}
      </div>
      {currentUrl && !choice.file && (
        <div className={styles.checkbox}>
          <input
            id={`${id}-remove`}
            type="checkbox"
            checked={choice.remove}
            onChange={(event) => onChange({ file: null, remove: event.target.checked })}
          />
          <label htmlFor={`${id}-remove`}>{t("image.remove")}</label>
        </div>
      )}
      {altFields(!choice.file && !keepsCurrent)}
    </>
  );
}
