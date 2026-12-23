import type { Logger } from "../../../src/domain/ports/Logger.js";

/** Kerää lokirivit muistiin, jotta testi voi varmistaa, ettei salasana päädy lokiin (001 H6). */
export class RecordingLogger implements Logger {
  readonly lines: string[] = [];

  info(message: string, context?: Record<string, unknown>): void {
    this.lines.push(`INFO ${message} ${JSON.stringify(context ?? {})}`);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.lines.push(`WARN ${message} ${JSON.stringify(context ?? {})}`);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.lines.push(`ERROR ${message} ${JSON.stringify(context ?? {})}`);
  }

  /** Kaikki rivit yhtenä tekstinä hakua varten. */
  text(): string {
    return this.lines.join("\n");
  }
}
