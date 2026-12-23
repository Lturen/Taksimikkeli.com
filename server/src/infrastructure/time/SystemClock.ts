import type { Clock } from "../../domain/shared/Clock.js";

/** Koneen kello. Ainoa paikka, jossa nyt-hetki luetaan (kielto 5). */
export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
