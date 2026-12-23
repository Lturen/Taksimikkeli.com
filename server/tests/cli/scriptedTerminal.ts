import type { CommandOutput, Prompt } from "../../src/cli/prompt.js";

/** Vastaa kysymyksiin annetussa järjestyksessä ja muistaa, mitkä kysyttiin piilotettuina. */
export class ScriptedPrompt implements Prompt {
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

/** Kerää komennon tulosteet. */
export class RecordingOutput implements CommandOutput {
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
