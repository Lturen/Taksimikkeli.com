import { useTranslation } from "react-i18next";
import { setStoredLanguage, useLanguage } from "../i18n/language";

/** Hallinnan kieli muistetaan laitteella, eikä se näy osoitteessa (A100). */
export function LanguageButton() {
  const { t } = useTranslation();
  const other = useLanguage() === "fi" ? "en" : "fi";
  return (
    <button
      type="button"
      lang={other}
      aria-label={t("nav.otherLanguage")}
      onClick={() => setStoredLanguage(other)}
    >
      {other.toUpperCase()}
    </button>
  );
}
