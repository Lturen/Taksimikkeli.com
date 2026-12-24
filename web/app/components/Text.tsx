import type { Language, LocalizedValue } from "../api/types";
import { useLanguage } from "../i18n/language";
import styles from "./Text.module.css";

/** Merkitsee tekstin kielen vain, kun se poikkeaa sivun kielestä (010 O6). */
export function useLangAttribute(lang: Language): Language | undefined {
  return useLanguage() === lang ? undefined : lang;
}

export function Localized({ value }: { value: LocalizedValue }) {
  return <span lang={useLangAttribute(value.lang)}>{value.text}</span>;
}

/** Käyttäjän teksti tekstinä: tyhjä rivi erottaa kappaleet, ja rivinvaihdot säilyvät (kielto 11). */
export function Paragraphs({ text, lang }: { text: string; lang?: Language | undefined }) {
  return (
    <div lang={lang} className={styles.text}>
      {text
        .split(/\n\s*\n/)
        .filter((paragraph) => paragraph.trim())
        .map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
    </div>
  );
}

export function LocalizedParagraphs({ value }: { value: LocalizedValue }) {
  return <Paragraphs text={value.text} lang={useLangAttribute(value.lang)} />;
}
