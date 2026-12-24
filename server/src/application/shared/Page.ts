/** Yksi sivu listasta (rajapinta.md, Listat ja sivutus). Ensimmäinen sivu on 1. */
export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
