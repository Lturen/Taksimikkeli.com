import { useState } from "react";
import { useRevalidator } from "react-router";

/**
 * Muutos hallinnassa: tekee pyynnön ja hakee sivun tiedot uudelleen. Tiedot haetaan myös virheen
 * jälkeen, koska joku toinen on voinut muuttaa samaa kohdetta.
 */
export function useAction() {
  const revalidator = useRevalidator();
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
    await revalidator.revalidate();
  }
  return { run, error, busy };
}
