import { useState } from "react";
import { useRevalidator } from "react-router";

/** Avoin lomake: uusi (`"new"`), muokattava kohde tai ei mitään. */
export function useEditor<T>(initial: T | "new" | null = null) {
  const revalidator = useRevalidator();
  const [target, setTarget] = useState(initial);
  return {
    target,
    /** Muokattava kohde tai `undefined`, kun luodaan uutta. */
    existing: target === "new" || target === null ? undefined : (target as T),
    open: (next: T | "new") => setTarget(() => next),
    close: () => setTarget(null),
    /** Tallennuksen jälkeen: sulje lomake ja hae lista uudelleen. */
    async saved() {
      setTarget(null);
      await revalidator.revalidate();
    },
  };
}
