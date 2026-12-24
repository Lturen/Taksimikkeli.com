import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import type { GetCurrentUser } from "../application/auth/GetCurrentUser.js";
import type { Login } from "../application/auth/Login.js";
import type { Logout } from "../application/auth/Logout.js";
import type { RefreshSession } from "../application/auth/RefreshSession.js";
import type { CreateShift } from "../application/shifts/CreateShift.js";
import type { DeleteShift } from "../application/shifts/DeleteShift.js";
import type { GetCalendar } from "../application/shifts/GetCalendar.js";
import type { GetVehiclesOnDuty } from "../application/shifts/GetVehiclesOnDuty.js";
import type { UpdateShift } from "../application/shifts/UpdateShift.js";
import type { ChangeOwnEmail } from "../application/users/ChangeOwnEmail.js";
import type { ChangeOwnPassword } from "../application/users/ChangeOwnPassword.js";
import type { CreateEmployee } from "../application/users/CreateEmployee.js";
import type { DeleteEmployee } from "../application/users/DeleteEmployee.js";
import type { ListUsers } from "../application/users/ListUsers.js";
import type { SetEmployeePassword } from "../application/users/SetEmployeePassword.js";
import type { UpdateEmployee } from "../application/users/UpdateEmployee.js";
import type { CreateVehicle } from "../application/vehicles/CreateVehicle.js";
import type { DeleteVehicle } from "../application/vehicles/DeleteVehicle.js";
import type { ListVehicles } from "../application/vehicles/ListVehicles.js";
import type { SetVehicleStatus } from "../application/vehicles/SetVehicleStatus.js";
import type { UpdateVehicle } from "../application/vehicles/UpdateVehicle.js";
import type { Logger } from "../domain/ports/Logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRoutes } from "./routes/authRoutes.js";
import { calendarRoutes, shiftRoutes } from "./routes/shiftRoutes.js";
import type { CookieOptions } from "./routes/sessionResponse.js";
import { meRoutes, userRoutes } from "./routes/userRoutes.js";
import { vehicleRoutes } from "./routes/vehicleRoutes.js";

/** Use caset, joita reitit kutsuvat. Täydentyy speksi kerrallaan. */
export interface UseCases {
  login: Login;
  refreshSession: RefreshSession;
  logout: Logout;
  getCurrentUser: GetCurrentUser;
  changeOwnEmail: ChangeOwnEmail;
  changeOwnPassword: ChangeOwnPassword;
  createEmployee: CreateEmployee;
  deleteEmployee: DeleteEmployee;
  listUsers: ListUsers;
  setEmployeePassword: SetEmployeePassword;
  updateEmployee: UpdateEmployee;
  createVehicle: CreateVehicle;
  deleteVehicle: DeleteVehicle;
  listVehicles: ListVehicles;
  setVehicleStatus: SetVehicleStatus;
  updateVehicle: UpdateVehicle;
  createShift: CreateShift;
  deleteShift: DeleteShift;
  getCalendar: GetCalendar;
  getVehiclesOnDuty: GetVehiclesOnDuty;
  updateShift: UpdateShift;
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

  const { useCases, cookie, timeZone } = deps;
  app.use("/api/auth", authRoutes({ ...useCases, cookie, timeZone }));
  app.use("/api/me", meRoutes({ ...useCases, cookie, timeZone }));
  app.use("/api/users", userRoutes({ ...useCases, timeZone }));
  app.use("/api/vehicles", vehicleRoutes({ ...useCases, timeZone }));
  app.use("/api/shifts", shiftRoutes({ ...useCases, timeZone }));
  app.use("/api/calendar", calendarRoutes({ ...useCases, timeZone }));

  app.use(errorHandler(deps.logger));
  return app;
}
