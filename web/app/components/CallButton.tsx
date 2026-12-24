import { useTranslation } from "react-i18next";
import { COMPANY } from "../seo/structuredData";
import { buttonClass } from "./Button";

/** Soittopainike (010 O2): numero näkyy aina. */
export function CallButton() {
  const { t } = useTranslation();
  return (
    <a
      className={buttonClass()}
      href={COMPANY.phone.href}
      aria-label={t("call.label", { phone: COMPANY.phone.text })}
    >
      {COMPANY.phone.text}
    </a>
  );
}
