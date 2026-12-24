import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { Settings } from "../api/types";
import { hashPassword } from "../auth/hashPassword";
import { FieldErrors } from "./errors";
import { TextField } from "./fields";
import type { Values } from "./Form";
import { useSettings } from "./SettingsContext";

const limits = ({ passwordMinLength: min, passwordMaxLength: max }: Settings) => ({ min, max });

/** Uusi salasana. Pituus tarkistetaan vain täällä, koska palvelin näkee vain tiivisteen (K3). */
export function NewPasswordField({ name, label }: { name: string; label: string }) {
  const { t } = useTranslation();
  return (
    <TextField
      name={name}
      type="password"
      label={label}
      hint={t("form.passwordHint", limits(useSettings()))}
      autoComplete="new-password"
      required
    />
  );
}

/** Uuden salasanan tiiviste, tai kentän virhe, jos pituus ei kelpaa (003 H7). */
export async function newPasswordHash(
  values: Values,
  name: string,
  settings: Settings,
  t: TFunction,
): Promise<string> {
  const password = values.text(name);
  const { min, max } = limits(settings);
  const length = [...password].length; // merkkejä kuten komennossa create-superadmin
  if (length < min || length > max) {
    throw new FieldErrors({ [name]: t("fieldErrors.passwordLength", { min, max }) });
  }
  return hashPassword(password);
}
