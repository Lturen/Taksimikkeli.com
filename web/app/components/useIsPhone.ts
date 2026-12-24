import { useSyncExternalStore } from "react";

const PHONE = "(max-width: 47.99rem)";

function subscribe(listener: () => void): () => void {
  const media = window.matchMedia(PHONE);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

/** Puhelimen leveys: kalenteri näyttää yhden päivän kerrallaan (A102). */
export const useIsPhone = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
