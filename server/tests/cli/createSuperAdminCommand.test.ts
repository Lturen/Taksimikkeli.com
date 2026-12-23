import { beforeEach, describe, expect, it } from "vitest";
import { CreateSuperAdmin } from "../../src/application/users/CreateSuperAdmin.js";
import {
  runCreateSuperAdmin,
  type CommandOutput,
  type Prompt,
} from "../../src/cli/createSuperAdminCommand.js";
import { FakePasswordHasher } from "../application/fakes/FakePasswordHasher.js";
import { FixedClock } from "../application/fakes/FixedClock.js";
import { InMemoryUnitOfWork } from "../application/fakes/InMemoryUnitOfWork.js";
import { sha256 } from "../application/fakes/sha256.js";
import { testSettings } from "../application/fakes/testSettings.js";

/**
 * Komento `npm run create-superadmin` ilman päätettä (A107).
 * Komento kysyy nimen, sähköpostin ja salasanan kahdesti, tarkistaa salasanan pituuden (K3)
 * ja tiivistää sen SHA-256:lla kuten frontti ennen use casea (001 O10).
 */

/** Vastaa kysymyksiin annetussa järjestyksessä ja muistaa, mitkä kysyttiin piilotettuina. */
class ScriptedPrompt implements Prompt {
  readonly hiddenQuestions: string[] = [];
  private readonly answers: string[];

  constructor(answers: string[]) {
    this.answers = [...answers];
  }

  async ask(_question: string): Promise<string> {
    return this.next();
  }

  async askHidden(question: string): Promise<string> {
    this.hiddenQuestions.push(question);
    return this.next();
  }

  private next(): string {
    const answer = this.answers.shift();
    if (answer === undefined) throw new Error("Komento kysyi enemmän kuin testi vastasi");
    return answer;
  }
}

class RecordingOutput implements CommandOutput {
  readonly lines: string[] = [];
  info(message: string): void {
    this.lines.push(`INFO ${message}`);
  }
  error(message: string): void {
    this.lines.push(`ERROR ${message}`);
  }
  text(): string {
    return this.lines.join("\n");
  }
}

let uow: InMemoryUnitOfWork;
let output: RecordingOutput;

async function run(answers: string[]): Promise<{ exitCode: number; prompt: ScriptedPrompt }> {
  const prompt = new ScriptedPrompt(answers);
  const exitCode = await runCreateSuperAdmin({
    prompt,
    output,
    createSuperAdmin: new CreateSuperAdmin({
      unitOfWork: uow,
      passwordHasher: new FakePasswordHasher(),
      clock: new FixedClock("2027-01-05T10:00:00+02:00"),
      settings: testSettings(),
    }),
    settings: testSettings(),
    hashPassword: sha256,
  });
  return { exitCode, prompt };
}

beforeEach(() => {
  uow = new InMemoryUnitOfWork();
  output = new RecordingOutput();
});

describe("create-superadmin – onnistuu", () => {
  it("luo SuperAdminin ja tallentaa salasanan frontin tavalla tiivistettynä", async () => {
    const { exitCode } = await run([
      "Mikko Muttilainen",
      "mikko@taksimikkeli.com",
      "Pomo-2026",
      "Pomo-2026",
    ]); // spec 001 A2, O10

    expect(exitCode).toBe(0);
    const saved = uow.users.all()[0];
    expect(saved?.role).toBe("SuperAdmin");
    expect(saved?.passwordHash).toBe(`fake-bcrypt:${sha256("Pomo-2026")}`);
    expect(output.text()).toContain("mikko@taksimikkeli.com");
  });

  it("kysyy salasanan piilotettuna eikä tulosta sitä", async () => {
    const { prompt } = await run(["Mikko", "mikko@taksimikkeli.com", "Pomo-2026", "Pomo-2026"]); // spec 001 O10

    expect(prompt.hiddenQuestions).toHaveLength(2);
    expect(output.text()).not.toContain("Pomo-2026");
    expect(output.text()).not.toContain(sha256("Pomo-2026"));
  });

  it.each([8, 128])("hyväksyy %i merkin salasanan", async (length) => {
    const password = "a".repeat(length);

    const { exitCode } = await run(["Mikko", "mikko@taksimikkeli.com", password, password]); // spec 001 A11

    expect(exitCode).toBe(0);
    expect(uow.users.all()).toHaveLength(1);
  });

  it("laskee salasanan pituuden merkkeinä, ei tavuina", async () => {
    const password = "ääääöööö"; // 8 merkkiä, 16 tavua UTF-8:na

    const { exitCode } = await run(["Mikko", "mikko@taksimikkeli.com", password, password]); // K3

    expect(exitCode).toBe(0);
  });
});

describe("create-superadmin – hylkää", () => {
  it.each([
    [["", "mikko@taksimikkeli.com", "Pomo-2026", "Pomo-2026"], "nimi puuttuu"],
    [["Mikko", "", "Pomo-2026", "Pomo-2026"], "sähköposti puuttuu"],
    [["Mikko", "mikko@taksimikkeli.com", "", ""], "salasana puuttuu"],
  ])("pysähtyy virheeseen, kun %j (%s)", async (answers, _reason) => {
    const { exitCode } = await run(answers); // spec 001 H11

    expect(exitCode).toBe(1);
    expect(uow.users.all()).toHaveLength(0);
    expect(output.lines.some((l) => l.startsWith("ERROR"))).toBe(true);
  });

  it.each([7, 129])("pysähtyy virheeseen %i merkin salasanalla", async (length) => {
    const password = "a".repeat(length);

    const { exitCode } = await run(["Mikko", "mikko@taksimikkeli.com", password, password]); // spec 001 H12

    expect(exitCode).toBe(1);
    expect(uow.users.all()).toHaveLength(0);
    expect(output.text()).toContain("8–128");
  });

  it("pysähtyy virheeseen, kun salasanat eivät täsmää", async () => {
    const { exitCode } = await run(["Mikko", "mikko@taksimikkeli.com", "Pomo-2026", "Pomo-2027"]);

    expect(exitCode).toBe(1);
    expect(uow.users.all()).toHaveLength(0);
  });

  it("pysähtyy virheeseen, kun sähköposti on jo käytössä", async () => {
    await run(["Mikko", "mikko@taksimikkeli.com", "Pomo-2026", "Pomo-2026"]);

    const { exitCode } = await run(["Joku", "MIKKO@taksimikkeli.com", "Uusi-2026", "Uusi-2026"]); // spec 001 H13

    expect(exitCode).toBe(1);
    expect(output.text()).toContain("Sähköposti on jo käytössä.");
    expect(uow.users.all()).toHaveLength(1);
  });

  it("pysähtyy virheeseen virheellisellä sähköpostilla", async () => {
    const { exitCode } = await run(["Mikko", "matti@", "Pomo-2026", "Pomo-2026"]); // spec 001 H14

    expect(exitCode).toBe(1);
    expect(output.text()).toContain("Sähköpostin muoto on virheellinen.");
  });
});
