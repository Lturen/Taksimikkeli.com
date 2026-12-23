import { describe, expect, it } from "vitest";
import { Announcement } from "../../src/domain/announcements/Announcement.js";

/** Entiteetti Announcement: tekstit (I1), ajat (I2) ja kellosta laskettu näkyvyys (I4). */

const NOW = new Date("2027-01-04T12:00:00+02:00");
const TUE = new Date("2027-01-05T08:00:00+02:00");
const WED = new Date("2027-01-06T08:00:00+02:00");
const MINUTE = 60_000;
const before = (time: Date) => new Date(time.getTime() - MINUTE);
const LIMITS = { titleMaxLength: 100, contentMaxLength: 2000 };

interface Input {
  title: { fi: string; en?: string };
  content: { fi: string; en?: string };
  visibleFrom: Date;
  visibleUntil: Date | null;
}
const INPUT: Input = {
  title: { fi: "Joulu" },
  content: { fi: "Ajamme jouluna" },
  visibleFrom: TUE,
  visibleUntil: WED,
};

const create = (overrides: Partial<Input> = {}) =>
  Announcement.create({ id: "i1", authorId: "mikko", ...INPUT, ...overrides }, LIMITS, NOW);

function announcement(overrides: Partial<Input> = {}): Announcement {
  const result = create(overrides);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

describe("Announcement.create", () => {
  it.each<[Partial<Input>, string]>([
    [{ title: { fi: "a".repeat(100) }, content: { fi: "a".repeat(2000) } }, "OK"], // spec 008 A10
    [{ visibleUntil: new Date(TUE.getTime() + MINUTE) }, "OK"],
    [{ visibleUntil: null }, "OK"],
    [{ title: { fi: " " } }, "FINNISH_TEXT_REQUIRED"], // spec 008 H3
    [{ content: { fi: "", en: "x" } }, "FINNISH_TEXT_REQUIRED"],
    [{ title: { fi: "a", en: "a".repeat(101) } }, "FIELD_INVALID"], // spec 008 H4
    [{ content: { fi: "a".repeat(2001) } }, "FIELD_INVALID"],
    [{ visibleUntil: TUE }, "INVALID_TIME_RANGE"], // spec 008 H5
    [{ visibleUntil: before(TUE) }, "INVALID_TIME_RANGE"],
  ])("tarkistaa tiedot (tapaus %#)", (overrides, expected) => {
    const result = create(overrides);

    expect(result.ok ? "OK" : result.error.code).toBe(expected);
  });
});

describe("Announcement.status ja isVisible", () => {
  it.each([
    [before(TUE), "Upcoming"], // spec 008 A2
    [TUE, "Active"],
    [before(WED), "Active"],
    [WED, "Expired"],
  ] as const)("%o → %s", (now, status) => {
    expect(announcement().status(now)).toBe(status);
    expect(announcement().isVisible(now)).toBe(status === "Active");
  });

  it("ilman päättymisaikaa näkyy, kunnes poistetaan", () => {
    const far = new Date("2037-01-01T00:00:00+02:00");

    expect(announcement({ visibleUntil: null }).isVisible(far)).toBe(true); // spec 008 A1
  });
});

describe("Announcement.update", () => {
  it("muuttaa tekstit ja ajat, ei kirjoittajaa eikä luontiaikaa", () => {
    const a = announcement();

    expect(a.update({ ...INPUT, visibleUntil: null }, LIMITS, WED).ok).toBe(true); // spec 008 A5, A6

    expect(a).toMatchObject({ authorId: "mikko", createdAt: NOW, editedAt: WED });
    expect(a.isVisible(WED)).toBe(true);
  });

  it("virheellinen muutos ei muuta mitään", () => {
    const a = announcement();
    const props = a.toProps();

    expect(a.update({ ...INPUT, visibleUntil: TUE }, LIMITS, WED).ok).toBe(false); // spec 008 H5
    expect(a.toProps()).toEqual(props);
  });
});
