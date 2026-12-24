import type { BlogPostRepository } from "./BlogPostRepository.js";
import type { ServiceOfferingRepository } from "./ServiceOfferingRepository.js";
import type { AnnouncementRepository } from "./AnnouncementRepository.js";
import type { RideOrderRepository } from "./RideOrderRepository.js";
import type { NoteRepository } from "./NoteRepository.js";
import type { LoginAttemptRepository } from "./LoginAttemptRepository.js";
import type { RefreshTokenRepository } from "./RefreshTokenRepository.js";
import type { ShiftRepository } from "./ShiftRepository.js";
import type { UserRepository } from "./UserRepository.js";
import type { VehicleRepository } from "./VehicleRepository.js";

/** Repositoriot, jotka ovat käytössä saman transaktion sisällä. */
export interface Repositories {
  users: UserRepository;
  loginAttempts: LoginAttemptRepository;
  refreshTokens: RefreshTokenRepository;
  vehicles: VehicleRepository;
  shifts: ShiftRepository;
  notes: NoteRepository;
  rideOrders: RideOrderRepository;
  announcements: AnnouncementRepository;
  services: ServiceOfferingRepository;
  blogPosts: BlogPostRepository;
}

/** Portti: yksi tietokantatransaktio (arkkitehtuuri.md, Konventiot). */
export interface UnitOfWork {
  run<T>(work: (repos: Repositories) => Promise<T>): Promise<T>;
}
