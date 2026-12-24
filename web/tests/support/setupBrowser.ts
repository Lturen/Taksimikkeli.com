// Ladataan ennen kuin yksikään testi korvaa kellon: TZDate perii sen Date-luokan, joka on voimassa latauksessa.
import "@date-fns/tz";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

/** Selaimen toiminnot, joita jsdomissa ei ole. */

/** Web Locks (A25): samannimiset tehtävät ajetaan yksi kerrallaan, kuten selaimen välilehtien välillä. */
export const lockNames: string[] = [];
const queues = new Map<string, Promise<unknown>>();
Object.defineProperty(navigator, "locks", {
  configurable: true,
  value: {
    request(name: string, ...rest: unknown[]) {
      lockNames.push(name);
      const task = rest.at(-1) as () => Promise<unknown>;
      const next = (queues.get(name) ?? Promise.resolve()).then(task, task);
      queues.set(
        name,
        next.catch(() => undefined),
      );
      return next;
    },
  },
});

window.scrollTo = () => undefined;
Element.prototype.scrollIntoView = () => undefined;
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }) as unknown as MediaQueryList;
// jsdomin dialogi ei osaa avautua eikä sulkeutua (vahvistukset, R13).
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
};

beforeEach(() => {
  lockNames.length = 0;
  localStorage.clear();
  sessionStorage.clear();
  for (const cookie of document.cookie.split("; ")) {
    document.cookie = `${cookie.split("=")[0]}=; Max-Age=0; Path=/`;
  }
  document.head.innerHTML = "";
});

afterEach(cleanup);
