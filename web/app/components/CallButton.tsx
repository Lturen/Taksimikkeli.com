import { useTranslation } from "react-i18next";
import { COMPANY } from "../seo/structuredData";
import { buttonClass } from "./Button";

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}

/** Soittopainike (010 O2): numero näkyy aina. */
export function CallButton() {
  const { t } = useTranslation();
  return (
    <a
      className={buttonClass()}
      href={COMPANY.phone.href}
      aria-label={t("call.label", { phone: COMPANY.phone.text })}
    >
      <PhoneIcon />
      {COMPANY.phone.text}
    </a>
  );
}
