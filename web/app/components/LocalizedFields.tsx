import { useTranslation } from "react-i18next";
import type { LocalizedText } from "../api/types";
import { TextField } from "./fields";
import { FieldRow, type Values } from "./Form";

interface Props {
  name: string;
  value?: LocalizedText | null | undefined;
  maxLength: number;
  rows?: number;
  disabled?: boolean;
  required?: boolean;
}

/** Suomen- ja englanninkielinen kenttä rinnakkain; vain suomi voi olla pakollinen (P1, I1). */
export function LocalizedFields({ name, value, required = true, ...field }: Props) {
  const { t } = useTranslation();
  const label = t(`fields.${name}`);
  return (
    <FieldRow>
      <TextField
        {...field}
        name={`${name}.fi`}
        label={t("form.inFinnish", { label })}
        defaultValue={value?.fi}
        required={required}
      />
      <TextField
        {...field}
        name={`${name}.en`}
        label={t("form.inEnglish", { label })}
        defaultValue={value?.en}
      />
    </FieldRow>
  );
}

export function localizedValue(values: Values, name: string): LocalizedText {
  const en = values.optional(`${name}.en`);
  return { fi: values.text(`${name}.fi`), ...(en ? { en } : {}) };
}
