import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import type { GetCurrentUser } from "../application/auth/GetCurrentUser.js";
import type { Login } from "../application/auth/Login.js";
import type { Logout } from "../application/auth/Logout.js";
import type { RefreshSession } from "../application/auth/RefreshSession.js";
import type { DeletePost } from "../application/blog/DeletePost.js";
import type { EditPost } from "../application/blog/EditPost.js";
import type { GetPost } from "../application/blog/GetPost.js";
import type { ListPosts } from "../application/blog/ListPosts.js";
import type { ListPublicPosts } from "../application/blog/ListPublicPosts.js";
import type { PublishPost } from "../application/blog/PublishPost.js";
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
import type { CreateService } from "../application/services/CreateService.js";
import type { DeleteService } from "../application/services/DeleteService.js";
import type { GetServiceBySlug } from "../application/services/GetServiceBySlug.js";
import type { ListPublicServices } from "../application/services/ListPublicServices.js";
import type { ListServices } from "../application/services/ListServices.js";
import type { ReorderServices } from "../application/services/ReorderServices.js";
import type { UpdateService } from "../application/services/UpdateService.js";
import type { CreateAnnouncement } from "../application/announcements/CreateAnnouncement.js";
import type { DeleteAnnouncement } from "../application/announcements/DeleteAnnouncement.js";
import type { ListAnnouncements } from "../application/announcements/ListAnnouncements.js";
import type { UpdateAnnouncement } from "../application/announcements/UpdateAnnouncement.js";
import type { GetFrontPage } from "../application/site/GetFrontPage.js";
import type { AcceptRideOrder } from "../application/rideOrders/AcceptRideOrder.js";
import type { GetRideOrder } from "../application/rideOrders/GetRideOrder.js";
import type { GetRideOrderOptions } from "../application/rideOrders/GetRideOrderOptions.js";
import type { ListRideOrders } from "../application/rideOrders/ListRideOrders.js";
import type { RejectRideOrder } from "../application/rideOrders/RejectRideOrder.js";
import type { SubmitRideOrder } from "../application/rideOrders/SubmitRideOrder.js";
import type { GetPublicSettings } from "../application/site/GetPublicSettings.js";
import type { GetSitemap } from "../application/site/GetSitemap.js";
import type { CreateNote } from "../application/notes/CreateNote.js";
import type { DeleteNote } from "../application/notes/DeleteNote.js";
import type { ListNotes } from "../application/notes/ListNotes.js";
import type { UpdateNote } from "../application/notes/UpdateNote.js";
import type { Logger } from "../domain/ports/Logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { authRoutes } from "./routes/authRoutes.js";
import { blogRoutes } from "./routes/blogRoutes.js";
import { imageRoutes } from "./routes/imageRoutes.js";
import { noteRoutes } from "./routes/noteRoutes.js";
import { rideOrderRoutes } from "./routes/rideOrderRoutes.js";
import { serviceRoutes } from "./routes/serviceRoutes.js";
import { announcementRoutes } from "./routes/announcementRoutes.js";
import { settingsRoutes, siteRoutes } from "./routes/siteRoutes.js";
import { calendarRoutes, shiftRoutes } from "./routes/shiftRoutes.js";
import type { CookieOptions } from "./routes/sessionResponse.js";
import { meRoutes, userRoutes } from "./routes/userRoutes.js";
import { vehicleRoutes } from "./routes/vehicleRoutes.js";

/** Use caset, joita reitit kutsuvat. */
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
  deletePost: DeletePost;
  editPost: EditPost;
  getPost: GetPost;
  listPosts: ListPosts;
  listPublicPosts: ListPublicPosts;
  publishPost: PublishPost;
  createService: CreateService;
  deleteService: DeleteService;
  getServiceBySlug: GetServiceBySlug;
  listPublicServices: ListPublicServices;
  listServices: ListServices;
  reorderServices: ReorderServices;
  updateService: UpdateService;
  createAnnouncement: CreateAnnouncement;
  deleteAnnouncement: DeleteAnnouncement;
  listAnnouncements: ListAnnouncements;
  updateAnnouncement: UpdateAnnouncement;
  getFrontPage: GetFrontPage;
  acceptRideOrder: AcceptRideOrder;
  getRideOrder: GetRideOrder;
  getRideOrderOptions: GetRideOrderOptions;
  listRideOrders: ListRideOrders;
  rejectRideOrder: RejectRideOrder;
  submitRideOrder: SubmitRideOrder;
  getPublicSettings: GetPublicSettings;
  getSitemap: GetSitemap;
  createNote: CreateNote;
  deleteNote: DeleteNote;
  listNotes: ListNotes;
  updateNote: UpdateNote;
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
  /** Kansio, josta ladatut kuvat tarjoillaan (UPLOADS_DIR). */
  uploadsDir: string;
  /** Kuvan enimmäiskoko, jonka jälkeen lataus katkaistaan (IMAGE_MAX_BYTES, B2). */
  imageMaxBytes: number;
}

/** Kokoaa Express-sovelluksen käynnistämättä sitä (arkkitehtuuri.md, api/app.ts). */
export function createApp(deps: AppDeps): Express {
  const app = express();
  app.disable("x-powered-by");
  if (deps.trustProxy) app.set("trust proxy", 1);
  app.use(express.json());
  app.use(cookieParser());

  const { useCases, cookie, timeZone, imageMaxBytes } = deps;
  app.use("/api/auth", authRoutes({ ...useCases, cookie, timeZone }));
  app.use("/api/me", meRoutes({ ...useCases, cookie, timeZone }));
  app.use("/api/users", userRoutes({ ...useCases, timeZone }));
  app.use("/api/vehicles", vehicleRoutes({ ...useCases, imageMaxBytes, timeZone }));
  app.use("/api/shifts", shiftRoutes({ ...useCases, timeZone }));
  app.use("/api/calendar", calendarRoutes({ ...useCases, timeZone }));
  app.use("/api/blog-posts", blogRoutes({ ...useCases, imageMaxBytes, timeZone }));
  app.use("/api/services", serviceRoutes({ ...useCases, imageMaxBytes, timeZone }));
  app.use("/api/announcements", announcementRoutes({ ...useCases, timeZone }));
  app.use("/api/notes", noteRoutes({ ...useCases, timeZone }));
  app.use("/api/ride-orders", rideOrderRoutes({ ...useCases, timeZone }));
  app.use("/api/settings", settingsRoutes(useCases));
  app.use("/api/site", siteRoutes({ ...useCases, timeZone }));
  app.use("/kuvat", imageRoutes(deps.uploadsDir));

  app.use(errorHandler(deps.logger));
  return app;
}
