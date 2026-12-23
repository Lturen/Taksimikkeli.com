import type { Logger } from "../../domain/ports/Logger.js";

/**
 * Loki konsoliin yhtenä JSON-rivinä, jonka systemd kerää (A82).
 * Kutsuja vastaa siitä, ettei kontekstissa ole salaisuuksia tai henkilötietoja (kielto 9).
 */
export class ConsoleLogger implements Logger {
  info(message: string, context?: Record<string, unknown>): void {
    console.log(line("info", message, context));
  }

  warn(message: string, context?: Record<string, unknown>): void {
    console.warn(line("warn", message, context));
  }

  error(message: string, context?: Record<string, unknown>): void {
    console.error(line("error", message, context));
  }
}

function line(level: string, message: string, context?: Record<string, unknown>): string {
  return JSON.stringify({ time: new Date().toISOString(), level, message, ...context });
}
