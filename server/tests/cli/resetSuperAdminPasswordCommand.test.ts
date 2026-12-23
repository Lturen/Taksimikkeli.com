import { beforeEach, describe, expect, it } from "vitest";
import { ResetSuperAdminPassword } from "../../src/application/users/ResetSuperAdminPassword.js";
import { runResetSuperAdminPassword } from "../../src/cli/resetSuperAdminPasswordCommand.js";
import { AuthFixture } from "../application/fakes/authFixture.js";
import { sha256 } from "../application/fakes/sha256.js";
import { RecordingOutput, ScriptedPrompt } from "./scriptedTerminal.js";

/** Komento `npm run reset-superadmin-password` ilman päätettä (K11, spec 003 A8, A107). */

const EMAIL = "mikko@taksimikkeli.com";
let f: AuthFixture;
let output: RecordingOutput;

async function run(answers: string[]) {
  const prompt = new ScriptedPrompt(answers);
  const exitCode = await runResetSuperAdminPassword({
    prompt,
    output,
    resetSuperAdminPassword: new ResetSuperAdminPassword({
      unitOfWork: f.uow,
      passwordHasher: f.passwordHasher,
      clock: f.clock,
      settings: f.settings,
    }),
    settings: f.settings,
    hashPassword: sha256,
  });
  return { exitCode, prompt };
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  output = new RecordingOutput();
  await f.seedUser({ email: EMAIL, role: "SuperAdmin" });
});

describe("reset-superadmin-password", () => {
  it("vaihtaa salasanan, kysyy sen piilotettuna eikä tulosta sitä", async () => {
    const { exitCode, prompt } = await run([EMAIL, "Uusi-2027", "Uusi-2027"]); // spec 003 A8

    expect(exitCode).toBe(0);
    expect(prompt.hiddenQuestions).toHaveLength(2);
    expect(output.text()).not.toContain("Uusi-2027");
    expect(output.text()).not.toContain(sha256("Uusi-2027"));
    expect((await f.tryLogin(EMAIL, "Uusi-2027")).ok).toBe(true);
  });

  it.each([
    [[EMAIL, "a".repeat(7), "a".repeat(7)], "8–128"],
    [[EMAIL, "a".repeat(129), "a".repeat(129)], "8–128"],
    [[EMAIL, "Uusi-2027", "Uusi-2028"], "eivät täsmää"],
    [["tuntematon@taksimikkeli.com", "Uusi-2027", "Uusi-2027"], "ei löydy"],
  ])("pysähtyy virheeseen (tapaus %#)", async (answers, message) => {
    const { exitCode } = await run(answers); // spec 003 H7

    expect(exitCode).toBe(1);
    expect(output.text()).toContain(message);
    expect((await f.tryLogin(EMAIL, "Taksi-2026")).ok).toBe(true);
  });
});
