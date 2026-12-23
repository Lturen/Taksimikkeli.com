import { createInterface } from "node:readline/promises";
import type { Prompt } from "./createSuperAdminCommand.js";

/** Kysymykset päätteessä. Piilotettu vastaus luetaan merkki kerrallaan ilman kaiutusta. */
export class TerminalPrompt implements Prompt {
  async ask(question: string): Promise<string> {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return await rl.question(question);
    } finally {
      rl.close();
    }
  }

  async askHidden(question: string): Promise<string> {
    const { stdin, stdout } = process;
    if (!stdin.isTTY)
      throw new Error("Salasana kysytään vain päätteessä. Aja komento interaktiivisesti.");

    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    return new Promise((resolve, reject) => {
      let value = "";
      const finish = (error?: Error) => {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        if (error) reject(error);
        else resolve(value);
      };
      const onData = (chunk: string) => {
        for (const char of chunk) {
          if (char === "\r" || char === "\n") return finish();
          if (char === "\u0003") return finish(new Error("Keskeytetty."));
          if (char === "\u007f" || char === "\b") {
            value = [...value].slice(0, -1).join("");
            continue;
          }
          value += char;
        }
      };
      stdin.on("data", onData);
    });
  }
}
