import { useEffect, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { i18nFor } from "./index";
import { useLanguage } from "./language";

/** Sivun kieli käännöksille ja selaimelle (`<html lang>`). */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useLanguage();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <I18nextProvider i18n={i18nFor(lang)}>{children}</I18nextProvider>;
}
