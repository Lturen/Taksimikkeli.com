import type { RouteConfigEntry } from "@react-router/dev/routes";
import { render } from "@testing-library/react";
import type { ComponentType } from "react";
import { createRoutesStub, useLocation } from "react-router";

/**
 * Piirtää koko sovelluksen selaimen tavoin reittitiedoston (`app/routes.ts`) mukaan, joten testi
 * avaa sivun osoitteella. Sovelluksen kehys on `app/root.tsx`:n oletusvienti (navigaatio, istunto ja
 * evästeruutu); `<html>`-runko on sen `Layout`issa, jota ei piirretä tässä.
 */

type Loader = (args: object) => unknown;
interface RouteModule {
  default?: ComponentType;
  loader?: Loader;
  clientLoader?: Loader;
  action?: Loader;
  clientAction?: Loader;
  ErrorBoundary?: ComponentType;
}
type StubRoute = Parameters<typeof createRoutesStub>[0][number];

const files = import.meta.glob<RouteModule>("../../app/**/*.{ts,tsx}");

async function load(file: string): Promise<RouteModule> {
  const found = files[`../../app/${file.replace(/^\.\//, "")}`];
  if (!found) throw new Error(`Tiedosto puuttuu: app/${file}`);
  return found();
}

function toStub(id: string, mod: RouteModule): StubRoute {
  const { loader, clientLoader } = mod;
  const load = clientLoader
    ? (args: object) => clientLoader({ ...args, serverLoader: () => loader?.(args) })
    : loader;
  const action = mod.clientAction ?? mod.action;
  return {
    id,
    ...(mod.default ? { Component: mod.default } : {}),
    ...(mod.ErrorBoundary ? { ErrorBoundary: mod.ErrorBoundary } : {}),
    ...(load ? { loader: load } : {}),
    ...(action ? { action } : {}),
    HydrateFallback: () => null,
  } as StubRoute;
}

async function toStubs(entries: RouteConfigEntry[]): Promise<StubRoute[]> {
  return Promise.all(
    entries.map(async (entry) => {
      const stub = {
        ...toStub(entry.id ?? `${entry.file}:${entry.path ?? ""}`, await load(entry.file)),
        ...(entry.path === undefined ? {} : { path: entry.path }),
      };
      if (entry.index) return { ...stub, index: true } as StubRoute;
      return { ...stub, children: await toStubs(entry.children ?? []) } as StubRoute;
    }),
  );
}

let currentPath = "";
function LocationProbe() {
  const { pathname, search, hash } = useLocation();
  currentPath = pathname + search + hash;
  return null;
}

/** Osoite, jossa sovellus on nyt. */
export const location = (): string => currentPath;

/** Avaa sovelluksen osoitteessa `path`. */
export async function openApp(path: string) {
  const routes = (await load("routes.ts")) as { default: unknown };
  const root = await load("root.tsx");
  const Root = root.default;
  const Stub = createRoutesStub([
    {
      ...toStub("root", root),
      Component: () => (
        <>
          <LocationProbe />
          {Root ? <Root /> : null}
        </>
      ),
      children: await toStubs((await routes.default) as RouteConfigEntry[]),
    } as StubRoute,
  ]);
  return render(<Stub initialEntries={[path]} />);
}
