import { createContext, useContext } from "react";
import type { Settings } from "../api/types";

/** Lomakkeiden rajat API:sta (kielto 8). `null`, kun sivu ei ole hakenut niitä. */
export const SettingsContext = createContext<Settings | null>(null);

export function useSettings(): Settings {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error("SettingsContext puuttuu");
  return settings;
}
