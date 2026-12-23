import { JSDOM } from "jsdom";
import { createRequestHandler, type ServerBuild } from "react-router";
import { createServer, type ViteDevServer } from "vite";

/** Palvelimen vastaus: status, HTML sellaisenaan ja sama jäsennettynä (ilman skriptien ajoa). */
export interface ServerPage {
  status: number;
  headers: Headers;
  html: string;
  document: Document;
}

/** Sovellus palvelimella ilman verkkoporttia: sama pyyntöjen käsittelijä kuin tuotannossa. */
export class ServerApp {
  private constructor(private readonly vite: ViteDevServer) {}

  static async start(): Promise<ServerApp> {
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: "custom",
      logLevel: "error",
    });
    return new ServerApp(vite);
  }

  async get(path: string, headers: Record<string, string> = {}): Promise<ServerPage> {
    const handler = createRequestHandler(
      () => this.vite.ssrLoadModule("virtual:react-router/server-build") as Promise<ServerBuild>,
      "production",
    );
    const response = await handler(new Request(`https://taksimikkeli.com${path}`, { headers }));
    const html = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      html,
      document: new JSDOM(html).window.document,
    };
  }

  async stop(): Promise<void> {
    await this.vite.close();
  }
}
