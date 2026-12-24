/** Rajapinnan tyypit (rajapinta.md, Tyypit). Ainoa paikka, jossa API:n muoto tunnetaan. */

export type Language = "fi" | "en";
export type Role = "SuperAdmin" | "Admin";
export type VehicleStatus = "InUse" | "InService";
export type RideOrderStatus = "New" | "Accepted" | "Rejected";
export type AnnouncementStatus = "Upcoming" | "Active" | "Expired";

export interface LocalizedText {
  fi: string;
  en?: string | null;
}
export interface LocalizedValue {
  text: string;
  lang: Language;
}
export interface Image<Alt> {
  url: string;
  width: number;
  height: number;
  alt?: Alt | null;
}
export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface Me {
  id: string;
  name: string;
  email: string;
  role: Role;
}
export interface AuthResult {
  accessToken: string;
  accessTokenExpiresAt: string;
  user: Me;
}
export interface User extends Me {
  createdAt: string;
  canEdit: boolean;
  canDelete: boolean;
}

export interface Note {
  id: string;
  content: string;
  authorName: string;
  createdAt: string;
  editedAt?: string | null;
  vehicle?: { id: string; name: string; isDeleted: boolean } | null;
  shift?: { id: string; startsAt: string; endsAt: string; driverName: string } | null;
  date?: string | null;
  canEdit: boolean;
  canDelete: boolean;
}
export interface Vehicle {
  id: string;
  name: string;
  registrationNumber: string;
  taxiNumber: string;
  seats: number;
  status: VehicleStatus;
  image?: Image<LocalizedText> | null;
  notes: Note[];
}
export interface Shift {
  id: string;
  driver: { id: string; name: string };
  vehicle: {
    id: string;
    name: string;
    taxiNumber: string;
    status: VehicleStatus;
    isDeleted: boolean;
  };
  startsAt: string;
  endsAt: string;
  info?: string | null;
  createdByName: string;
  notes: Note[];
  vehicleInService: boolean;
  canEdit: boolean;
  canEditEndOnly: boolean;
  canDelete: boolean;
}
export interface Calendar {
  from: string;
  to: string;
  shifts: Shift[];
  dayNotes: { date: string; notes: Note[] }[];
}
export interface OnDuty {
  at: string;
  onDuty: {
    vehicle: { id: string; name: string; taxiNumber: string };
    driverName: string;
    shiftId: string;
    endsAt: string;
  }[];
  inService: { id: string; name: string; taxiNumber: string }[];
}

export interface PublicBlogPost {
  slug: string;
  title: string;
  content: string;
  language: Language;
  byline: string;
  publishedAt: string;
  editedAt?: string | null;
  image?: Image<string> | null;
}
export interface BlogPost extends PublicBlogPost {
  id: string;
  showAuthorName: boolean;
  authorName: string;
  canEdit: boolean;
  canDelete: boolean;
}

export interface Service {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  image?: Image<LocalizedText> | null;
  visible: boolean;
  position: number;
  createdAt: string;
  editedAt?: string | null;
}
export interface PublicService {
  slug: string;
  title: LocalizedValue;
  description: LocalizedValue;
  image?: Image<LocalizedValue> | null;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: LocalizedText;
  content: LocalizedText;
  visibleFrom: string;
  visibleUntil?: string | null;
  status: AnnouncementStatus;
  authorName: string;
  createdAt: string;
  editedAt?: string | null;
}
export interface PublicAnnouncement {
  title: LocalizedValue;
  content: LocalizedValue;
}
export interface FleetCard {
  name: string;
  seats: number;
  taxiNumber: string;
  image?: Image<LocalizedValue> | null;
}
export interface HomeContent {
  announcements: PublicAnnouncement[];
  services: PublicService[];
  fleet: FleetCard[];
}
export interface SitemapContent {
  services: { slug: string; updatedAt: string }[];
  blogPosts: { slug: string; language: Language; updatedAt: string }[];
}

export interface RideOrderOptions {
  canOrder: boolean;
  maxPassengers: number;
  vehicles: { id: string; name: string; seats: number; taxiNumber: string }[];
}
export interface RideOrder {
  id: string;
  status: RideOrderStatus;
  name: string;
  phone: string;
  email: string;
  pickupAddress: string;
  destination: string;
  pickupTime: string;
  passengers: number;
  requestedVehicle?: { id: string; name: string; taxiNumber: string; isDeleted: boolean } | null;
  details?: string | null;
  language: Language;
  ipAddress: string;
  device: string;
  consentAt: string;
  createdAt: string;
  decidedByName?: string | null;
  decidedAt?: string | null;
  message?: string | null;
  responseSentAt?: string | null;
  pickupTimePassed: boolean;
  canAccept: boolean;
  canReject: boolean;
}

/** Julkiset asetukset: lomakkeiden rajat (kielto 8). */
export interface Settings {
  passwordMinLength: number;
  passwordMaxLength: number;
  userNameMaxLength: number;
  emailMaxLength: number;
  vehicleNameMaxLength: number;
  registrationNumberMaxLength: number;
  taxiNumberMaxLength: number;
  maxSeats: number;
  shiftMaxHours: number;
  shiftInfoMaxLength: number;
  calendarMaxRangeDays: number;
  noteMaxLength: number;
  blogTitleMaxLength: number;
  blogContentMaxLength: number;
  imageMaxBytes: number;
  imageAltMaxLength: number;
  serviceTitleMaxLength: number;
  serviceDescriptionMaxLength: number;
  announcementTitleMaxLength: number;
  announcementContentMaxLength: number;
  rideOrderNameMaxLength: number;
  rideOrderPhoneMinLength: number;
  rideOrderPhoneMaxLength: number;
  rideOrderAddressMaxLength: number;
  rideOrderDetailsMaxLength: number;
  rideOrderMessageMaxLength: number;
  pickupMinHoursAhead: number;
  pickupMaxMonthsAhead: number;
}

export interface ErrorDetails {
  field?: string;
  reason?: string;
  min?: number;
  max?: number;
  retryAfterSeconds?: number;
}
