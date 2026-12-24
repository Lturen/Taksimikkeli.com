import type { AuthResult, ErrorDetails } from "./types";

/**
 * Selaimen yhteys API:iin. Liittää access-tokenin, uusii vanhentuneen ja toistaa pyynnön kerran (002).
 * Token on vain tässä muuttujassa, ei selaimen tallennustilassa (A84, kielto 3).
 */

/** API:n hylkäys. Käyttäjälle näytetään koodin käännös, ei palvelimen viestiä. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: ErrorDetails = {},
  ) {
    super(code);
  }
}

/** Sama nimi kaikilla välilehdillä: vain yksi uusii tokenin kerrallaan (A25). */
const REFRESH_LOCK = "taksimikkeli-refresh";

let accessToken: string | null = null;
const lostListeners = new Set<() => void>();

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

/** Kutsutaan, kun istunto päättyi eikä sitä voi uusia. Palauttaa kuuntelun lopetuksen. */
export function onSessionLost(listener: () => void): () => void {
  lostListeners.add(listener);
  return () => lostListeners.delete(listener);
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  /** JSON-runko tai kuvallinen lomake. */
  body?: object | FormData;
}

async function send(path: string, { method = "GET", body }: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";
  try {
    return await fetch(path, {
      method,
      headers,
      ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError(0, "NETWORK");
  }
}

async function toError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as {
    code?: string;
    details?: ErrorDetails;
  } | null;
  return new ApiError(response.status, body?.code ?? "INTERNAL_ERROR", body?.details);
}

/** Uusii tokenit refresh-evästeellä. `null` = kukaan ei ole kirjautunut. */
export async function refreshSession(): Promise<AuthResult | null> {
  return navigator.locks.request(REFRESH_LOCK, async () => {
    const response = await send("/api/auth/refresh", { method: "POST" });
    if (response.status === 401) return null;
    if (!response.ok) throw await toError(response);
    const result = (await response.json()) as AuthResult;
    accessToken = result.accessToken;
    return result;
  });
}

let renewal: Promise<boolean> | null = null;

/** Uusii vanhentuneen tokenin kerran, vaikka moni pyyntö huomaisi sen yhtä aikaa (002 A10). */
function renew(expired: string | null): Promise<boolean> {
  if (accessToken !== expired) return Promise.resolve(accessToken !== null);
  renewal ??= refreshSession()
    .then((result) => {
      if (result) return true;
      accessToken = null;
      for (const listener of lostListeners) listener();
      return false;
    })
    .finally(() => {
      renewal = null;
    });
  return renewal;
}

/** Pyyntö API:lle. Virhevastaus heitetään `ApiError`ina. */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const used = accessToken;
  let response = await send(path, options);
  if (response.status === 401 && used) {
    const error = await toError(response);
    if (error.code !== "TOKEN_EXPIRED" && error.code !== "AUTH_REQUIRED") throw error;
    if (!(await renew(used))) throw error;
    response = await send(path, options);
  }
  if (!response.ok) throw await toError(response);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** Kyselyosa ilman tyhjiä arvoja, esim. `?page=2`. */
export function query(params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

/** Kuvallisen lomakkeen pyyntö: `data` JSONina ja valinnainen `image` (rajapinta.md). */
export function multipart(data: object, image: File | null): FormData {
  const form = new FormData();
  form.append("data", JSON.stringify(data));
  if (image) form.append("image", image);
  return form;
}
