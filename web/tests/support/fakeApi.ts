/**
 * Käsin kirjoitettu API testeihin: korvaa `fetch`in sekä palvelimella (loader) että selaimessa.
 * Tuntematon reitti vastaa 404, joten puuttuva testidata näkyy heti.
 */

export interface ApiRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: Headers;
  /** JSON-runko, `FormData` tai `null`. */
  body: unknown;
}

export interface ApiResponse {
  status?: number;
  body?: unknown;
}

type Handler = (request: ApiRequest) => ApiResponse | Promise<ApiResponse>;

/** Virhevastaus rajapinta.md:n muodossa. Viesti on tarkoituksella sellainen, jota ei saa näyttää. */
export function apiError(status: number, code: string, details?: object): ApiResponse {
  return { status, body: { code, message: "PALVELIMEN VIESTI", ...(details ? { details } : {}) } };
}

export class FakeApi {
  readonly requests: ApiRequest[] = [];
  private readonly handlers = new Map<string, Handler>();
  private readonly realFetch = globalThis.fetch;

  /** Vastaus reitille, esim. `on("GET /api/site/home", { body })`. Myöhempi korvaa aiemman. */
  on(route: string, response: ApiResponse | Handler): this {
    this.handlers.set(route, typeof response === "function" ? response : () => response);
    return this;
  }

  install(): this {
    globalThis.fetch = (input, init) => this.handle(input, init);
    return this;
  }

  uninstall(): void {
    globalThis.fetch = this.realFetch;
  }

  /** Pyynnöt yhteen reittiin, esim. `sent("POST /api/ride-orders")`. */
  sent(route: string): ApiRequest[] {
    return this.requests.filter((r) => `${r.method} ${r.path}` === route);
  }

  private async handle(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, "http://localhost");
    if (!url.pathname.startsWith("/api/")) return new Response(null, { status: 404 });

    const source = input instanceof Request ? input : undefined;
    const rawBody = init?.body ?? (source?.body ? await source.text() : null);
    const request: ApiRequest = {
      method: (init?.method ?? source?.method ?? "GET").toUpperCase(),
      path: url.pathname,
      query: url.searchParams,
      headers: new Headers(init?.headers ?? source?.headers),
      body: typeof rawBody === "string" && rawBody !== "" ? JSON.parse(rawBody) : rawBody,
    };
    this.requests.push(request);

    const handler = this.handlers.get(`${request.method} ${request.path}`);
    const { status = 200, body } = handler
      ? await handler(request)
      : apiError(404, "INTERNAL_ERROR", { route: `${request.method} ${request.path}` });
    return new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }
}
