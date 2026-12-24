import type { UserRepository } from "../../domain/ports/UserRepository.js";

/** Käyttäjien nimet tunnisteella, myös poistettujen (B6, K8). Jokaisen on oltava olemassa. */
export async function loadUserNames(
  users: UserRepository,
  ids: readonly string[],
): Promise<(id: string) => string> {
  const names = new Map((await users.listByIds([...new Set(ids)])).map((u) => [u.id, u.name]));
  return (id) => {
    const name = names.get(id);
    if (name === undefined) throw new Error("Viitattua käyttäjää ei ole");
    return name;
  };
}
