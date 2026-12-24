import { ZonedLocalTime } from "../../../src/infrastructure/time/ZonedLocalTime.js";

/** Suomen aika testeihin. Oikea toteutus kelpaa, koska se on puhdas laskenta ilman koneen kelloa. */
export const helsinkiTime = new ZonedLocalTime("Europe/Helsinki");
