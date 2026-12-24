import { apiFetch, multipart } from "./client";
import type { LocalizedText, Service } from "./types";

/** Palveluiden hallinta (007). */

export interface ServiceInput {
  title: LocalizedText;
  description: LocalizedText;
  visible: boolean;
  imageAlt?: LocalizedText;
  removeImage?: boolean;
}

export const listServices = () => apiFetch<Service[]>("/api/services");

export const createService = (input: ServiceInput, image: File | null) =>
  apiFetch<Service>("/api/services", { method: "POST", body: multipart(input, image) });

export const updateService = (id: string, input: ServiceInput, image: File | null) =>
  apiFetch<Service>(`/api/services/${id}`, { method: "PUT", body: multipart(input, image) });

export const reorderServices = (serviceIds: string[]) =>
  apiFetch<Service[]>("/api/services/order", { method: "PUT", body: { serviceIds } });

export const deleteService = (id: string) =>
  apiFetch<void>(`/api/services/${id}`, { method: "DELETE" });
