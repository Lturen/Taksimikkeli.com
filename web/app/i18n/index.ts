import { createInstance, type i18n, type TFunction } from "i18next";
import type { Language } from "../api/types";
import en from "./en.json";
import fi from "./fi.json";

/** Käännökset. Kummallakin kielellä on oma instanssi, joten palvelimen pyynnöt eivät sekoitu. */

function create(lng: Language): i18n {
  const instance = createInstance();
  void instance.init({
    lng,
    fallbackLng: false,
    initAsync: false,
    resources: { fi: { translation: fi }, en: { translation: en } },
    // React suojaa tekstin itse.
    interpolation: { escapeValue: false },
  });
  return instance;
}

const instances: Record<Language, i18n> = { fi: create("fi"), en: create("en") };

export const i18nFor = (lang: Language): i18n => instances[lang];
export const translator = (lang: Language): TFunction => instances[lang].t;
