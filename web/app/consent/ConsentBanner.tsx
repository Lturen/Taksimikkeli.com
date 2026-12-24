import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../components/Button";
import { startAnalytics, stopAnalytics } from "./analytics";
import styles from "./ConsentBanner.module.css";
import { readConsent, saveConsent, type Consent } from "./consentStore";

interface Props {
  measurementId: string;
  maxAgeDays: number;
  /** Kävijä avasi evästeasetukset alatunnisteesta. */
  reopened: boolean;
  onClose: () => void;
}

/** Evästeruutu (010 A10–A13). Valinta luetaan vasta selaimessa. */
export function ConsentBanner({ measurementId, maxAgeDays, reopened, onClose }: Props) {
  const { t } = useTranslation();
  const [undecided, setUndecided] = useState(false);

  useEffect(() => {
    const consent = readConsent(maxAgeDays);
    setUndecided(consent === null);
    if (consent === "statistics") startAnalytics(measurementId);
  }, [measurementId, maxAgeDays]);

  if (!undecided && !reopened) return null;

  function choose(choice: Consent) {
    saveConsent(choice);
    if (choice === "statistics") startAnalytics(measurementId);
    else stopAnalytics(measurementId);
    setUndecided(false);
    onClose();
  }

  return (
    <section className={styles.banner} aria-label={t("consent.title")}>
      <p>{t("consent.text")}</p>
      <div className={styles.actions}>
        <Button onClick={() => choose("statistics")}>{t("consent.accept")}</Button>
        <Button onClick={() => choose("necessary")}>{t("consent.necessary")}</Button>
      </div>
    </section>
  );
}
