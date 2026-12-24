import { createApp } from "./api/app.js";
import { GetCurrentUser } from "./application/auth/GetCurrentUser.js";
import { Login } from "./application/auth/Login.js";
import { Logout } from "./application/auth/Logout.js";
import { RefreshSession } from "./application/auth/RefreshSession.js";
import { DeletePost } from "./application/blog/DeletePost.js";
import { EditPost } from "./application/blog/EditPost.js";
import { GetPost } from "./application/blog/GetPost.js";
import { ListPosts } from "./application/blog/ListPosts.js";
import { ListPublicPosts } from "./application/blog/ListPublicPosts.js";
import { PublishPost } from "./application/blog/PublishPost.js";
import { CreateShift } from "./application/shifts/CreateShift.js";
import { DeleteShift } from "./application/shifts/DeleteShift.js";
import { GetCalendar } from "./application/shifts/GetCalendar.js";
import { GetVehiclesOnDuty } from "./application/shifts/GetVehiclesOnDuty.js";
import { UpdateShift } from "./application/shifts/UpdateShift.js";
import { CreateService } from "./application/services/CreateService.js";
import { DeleteService } from "./application/services/DeleteService.js";
import { GetServiceBySlug } from "./application/services/GetServiceBySlug.js";
import { ListPublicServices } from "./application/services/ListPublicServices.js";
import { ListServices } from "./application/services/ListServices.js";
import { ReorderServices } from "./application/services/ReorderServices.js";
import { UpdateService } from "./application/services/UpdateService.js";
import { CreateAnnouncement } from "./application/announcements/CreateAnnouncement.js";
import { DeleteAnnouncement } from "./application/announcements/DeleteAnnouncement.js";
import { ListAnnouncements } from "./application/announcements/ListAnnouncements.js";
import { UpdateAnnouncement } from "./application/announcements/UpdateAnnouncement.js";
import { GetFrontPage } from "./application/site/GetFrontPage.js";
import { AcceptRideOrder } from "./application/rideOrders/AcceptRideOrder.js";
import { GetRideOrder } from "./application/rideOrders/GetRideOrder.js";
import { GetRideOrderOptions } from "./application/rideOrders/GetRideOrderOptions.js";
import { ListRideOrders } from "./application/rideOrders/ListRideOrders.js";
import { RejectRideOrder } from "./application/rideOrders/RejectRideOrder.js";
import { SubmitRideOrder } from "./application/rideOrders/SubmitRideOrder.js";
import { GetPublicSettings } from "./application/site/GetPublicSettings.js";
import { GetSitemap } from "./application/site/GetSitemap.js";
import { CreateNote } from "./application/notes/CreateNote.js";
import { DeleteNote } from "./application/notes/DeleteNote.js";
import { ListNotes } from "./application/notes/ListNotes.js";
import { UpdateNote } from "./application/notes/UpdateNote.js";
import { ChangeOwnEmail } from "./application/users/ChangeOwnEmail.js";
import { ChangeOwnPassword } from "./application/users/ChangeOwnPassword.js";
import { CreateEmployee } from "./application/users/CreateEmployee.js";
import { DeleteEmployee } from "./application/users/DeleteEmployee.js";
import { ListUsers } from "./application/users/ListUsers.js";
import { SetEmployeePassword } from "./application/users/SetEmployeePassword.js";
import { UpdateEmployee } from "./application/users/UpdateEmployee.js";
import { CreateVehicle } from "./application/vehicles/CreateVehicle.js";
import { DeleteVehicle } from "./application/vehicles/DeleteVehicle.js";
import { ListVehicles } from "./application/vehicles/ListVehicles.js";
import { SetVehicleStatus } from "./application/vehicles/SetVehicleStatus.js";
import { UpdateVehicle } from "./application/vehicles/UpdateVehicle.js";
import { ConsoleEmailSender } from "./infrastructure/email/ConsoleEmailSender.js";
import { SmtpEmailSender } from "./infrastructure/email/SmtpEmailSender.js";
import { SharpDiskImageStore } from "./infrastructure/images/SharpDiskImageStore.js";
import { ConsoleLogger } from "./infrastructure/logging/ConsoleLogger.js";
import { PrismaUnitOfWork } from "./infrastructure/persistence/PrismaUnitOfWork.js";
import { createPrismaClient } from "./infrastructure/persistence/prismaClient.js";
import { BcryptPasswordHasher } from "./infrastructure/security/BcryptPasswordHasher.js";
import { JwtTokenService } from "./infrastructure/security/JwtTokenService.js";
import { ConfigError, loadConfig } from "./infrastructure/settings/EnvSettings.js";
import { SystemClock } from "./infrastructure/time/SystemClock.js";
import { ZonedLocalTime } from "./infrastructure/time/ZonedLocalTime.js";

/**
 * Composition root: luo Infrastructuren toteutukset kerran, antaa ne use caseille
 * ja käynnistää Expressin (arkkitehtuuri.md, Elinkaari).
 */
async function main(): Promise<void> {
  const logger = new ConsoleLogger();

  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
  const { settings, server } = config;

  const prisma = createPrismaClient(server.databaseUrl);
  const unitOfWork = new PrismaUnitOfWork(prisma);
  const passwordHasher = new BcryptPasswordHasher(server.bcryptCost);
  const tokenService = new JwtTokenService(server.jwtSecret);
  const clock = new SystemClock();
  const imageStore = new SharpDiskImageStore(
    {
      uploadsDir: server.uploadsDir,
      maxWidthPx: server.imageMaxWidthPx,
      webpQuality: server.imageWebpQuality,
    },
    logger,
  );
  const localTime = new ZonedLocalTime(server.timeZone);
  const rendering = { publicSiteUrl: server.publicSiteUrl, timeZone: server.timeZone };
  const emailSender =
    server.email.mode === "smtp"
      ? new SmtpEmailSender(server.email, rendering)
      : new ConsoleEmailSender(rendering);

  const login = new Login({ unitOfWork, passwordHasher, tokenService, clock, settings });
  const refreshSession = new RefreshSession({ unitOfWork, tokenService, clock, settings });
  const logout = new Logout({ unitOfWork, tokenService, clock });
  const getCurrentUser = new GetCurrentUser({ unitOfWork, tokenService, clock });

  const app = createApp({
    useCases: {
      login,
      refreshSession,
      logout,
      getCurrentUser,
      listUsers: new ListUsers({ unitOfWork }),
      createEmployee: new CreateEmployee({ unitOfWork, passwordHasher, clock, settings }),
      updateEmployee: new UpdateEmployee({ unitOfWork, settings }),
      deleteEmployee: new DeleteEmployee({ unitOfWork, clock }),
      setEmployeePassword: new SetEmployeePassword({ unitOfWork, passwordHasher, clock }),
      changeOwnPassword: new ChangeOwnPassword({
        unitOfWork,
        passwordHasher,
        tokenService,
        clock,
        settings,
      }),
      changeOwnEmail: new ChangeOwnEmail({ unitOfWork, passwordHasher, clock, settings }),
      listVehicles: new ListVehicles({ unitOfWork }),
      createVehicle: new CreateVehicle({ unitOfWork, settings, imageStore, logger }),
      updateVehicle: new UpdateVehicle({ unitOfWork, settings, imageStore, logger }),
      setVehicleStatus: new SetVehicleStatus({ unitOfWork }),
      deleteVehicle: new DeleteVehicle({ unitOfWork, clock, imageStore, logger }),
      createShift: new CreateShift({ unitOfWork, clock, settings }),
      updateShift: new UpdateShift({ unitOfWork, clock, settings }),
      deleteShift: new DeleteShift({ unitOfWork, clock }),
      getCalendar: new GetCalendar({ unitOfWork, clock, settings, localTime }),
      getVehiclesOnDuty: new GetVehiclesOnDuty({ unitOfWork, clock }),
      listPosts: new ListPosts({ unitOfWork, settings }),
      publishPost: new PublishPost({ unitOfWork, clock, settings, imageStore, logger }),
      editPost: new EditPost({ unitOfWork, clock, settings, imageStore, logger }),
      deletePost: new DeletePost({ unitOfWork, imageStore, logger }),
      listPublicPosts: new ListPublicPosts({ unitOfWork, settings }),
      getPost: new GetPost({ unitOfWork, settings }),
      createService: new CreateService({ unitOfWork, clock, settings, imageStore, logger }),
      deleteService: new DeleteService({ unitOfWork, imageStore, logger }),
      getServiceBySlug: new GetServiceBySlug({ unitOfWork }),
      listPublicServices: new ListPublicServices({ unitOfWork }),
      listServices: new ListServices({ unitOfWork }),
      reorderServices: new ReorderServices({ unitOfWork }),
      updateService: new UpdateService({ unitOfWork, clock, settings, imageStore, logger }),
      createAnnouncement: new CreateAnnouncement({ unitOfWork, clock, settings }),
      deleteAnnouncement: new DeleteAnnouncement({ unitOfWork }),
      listAnnouncements: new ListAnnouncements({ unitOfWork, clock }),
      updateAnnouncement: new UpdateAnnouncement({ unitOfWork, clock, settings }),
      getFrontPage: new GetFrontPage({ unitOfWork, clock, settings }),
      acceptRideOrder: new AcceptRideOrder({ unitOfWork, clock, settings, emailSender, logger }),
      getRideOrder: new GetRideOrder({ unitOfWork, clock }),
      getRideOrderOptions: new GetRideOrderOptions({ unitOfWork }),
      listRideOrders: new ListRideOrders({ unitOfWork, clock }),
      rejectRideOrder: new RejectRideOrder({ unitOfWork, clock, settings, emailSender, logger }),
      submitRideOrder: new SubmitRideOrder({
        unitOfWork,
        clock,
        settings,
        localTime,
        emailSender,
        logger,
      }),
      getPublicSettings: new GetPublicSettings({ settings }),
      getSitemap: new GetSitemap({ unitOfWork }),
      createNote: new CreateNote({ unitOfWork, clock, settings }),
      deleteNote: new DeleteNote({ unitOfWork }),
      listNotes: new ListNotes({ unitOfWork, settings, localTime }),
      updateNote: new UpdateNote({ unitOfWork, clock, settings }),
    },
    logger,
    cookie: { secure: server.publicSiteUrl.startsWith("https://") },
    timeZone: server.timeZone,
    trustProxy: server.trustProxy,
    uploadsDir: server.uploadsDir,
    imageMaxBytes: settings.imageMaxBytes,
  });

  const httpServer = app.listen(server.port, () => {
    logger.info("API käynnissä", { port: server.port, nodeEnv: server.nodeEnv });
  });

  const shutdown = (signal: string) => {
    logger.info("API pysähtyy", { signal });
    httpServer.close(() => {
      void prisma.$disconnect().then(() => process.exit(0));
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

void main();
