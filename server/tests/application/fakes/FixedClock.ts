import type { Clock } from "../../../src/domain/shared/Clock.js";

/** Kiinteä ja siirrettävä kello testeihin (arkkitehtuuri.md, kielto 5). */
export class FixedClock implements Clock {
  private current: Date;

  constructor(iso: string) {
    this.current = new Date(iso);
  }

  now(): Date {
    return new Date(this.current.getTime());
  }

  /** Asettaa kellon annettuun hetkeen. */
  set(iso: string): void {
    this.current = new Date(iso);
  }

  /** Siirtää kelloa eteenpäin annetun määrän minuutteja. */
  advanceMinutes(minutes: number): void {
    this.current = new Date(this.current.getTime() + minutes * 60_000);
  }
}
