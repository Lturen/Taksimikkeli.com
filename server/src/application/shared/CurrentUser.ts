import type { Role } from "../../domain/users/Role.js";

/** Kirjautunut kutsuja tietokannasta luettuna (J4). Annetaan use caseille komennossa. */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}
