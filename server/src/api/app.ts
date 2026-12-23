import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import type { Login } from "../application/auth/Login.js";
import type { Logger } from "../domain/ports/Logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRoutes, type CookieOptions } from "./routes/authRoutes.js";

/** Use caset, joita reitit kutsuvat. Täydentyy speksi kerrallaan. */
export interface UseCases {
  login: Login;
}

/** Sovelluksen kokoamisen riippuvuudet. `main.ts` ja testit antavat ne. */
export interface AppDeps {
  useCases: UseCases;
  logger: Logger;
  cookie: CookieOptions;
  /** Aikavyöhyke, jossa vastausten hetket näytetään (TIME_ZONE). */
  timeZone: string;
  /** Luotetaanko nginxin X-Forwarded-For-otsikkoon (TRUST_PROXY, kielto 13). */
  trustProxy: boolean;
}

/** Kokoaa Express-sovelluksen käynnistämättä sitä (arkkitehtuuri.md, api/app.ts). */
export function createApp(deps: AppDeps): Express {
  const app = express();
  app.disable("x-powered-by");
  if (deps.trustProxy) app.set("trust proxy", 1);
  app.use(express.json());
  app.use(cookieParser());

  app.use(
    "/api/auth",
    authRoutes({ login: deps.useCases.login, cookie: deps.cookie, timeZone: deps.timeZone }),
  );

  app.use(errorHandler(deps.logger));
  return app;
}
