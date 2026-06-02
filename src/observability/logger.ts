export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  [key: string]: unknown;
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const LEVEL_ICONS: Record<LogLevel, string> = {
  debug: "🔍",
  info: "ℹ️",
  warn: "⚠️",
  error: "❌",
};

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

let currentLogLevel: LogLevel = "info";

export function setLogLevel(level: LogLevel): void {
  currentLogLevel = level;
}

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[currentLogLevel];
}

function toISOString(): string {
  try {
    return new Date().toISOString();
  } catch {
    return "unknown-time";
  }
}

function log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  try {
    if (!shouldLog(level)) {
      return;
    }

    const entry: LogEntry = {
      timestamp: toISOString(),
      level,
      message,
      ...(meta ?? {}),
    };

    if (isProduction()) {
      const output = JSON.stringify(entry);
      if (level === "error") {
        console.error(output);
      } else if (level === "warn") {
        console.warn(output);
      } else {
        console.log(output);
      }
    } else {
      const icon = LEVEL_ICONS[level];
      const prefix = `${icon} [${level.toUpperCase()}]`;
      const time = entry.timestamp;
      const metaStr = meta && Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";

      if (level === "error") {
        console.error(`${prefix} ${time} — ${message}${metaStr}`);
      } else if (level === "warn") {
        console.warn(`${prefix} ${time} — ${message}${metaStr}`);
      } else {
        console.log(`${prefix} ${time} — ${message}${metaStr}`);
      }
    }
  } catch {
    // Logger must never throw — fall back to raw console.log
    try {
      console.log(`[${level}] ${message}`);
    } catch {
      // Silent fail — nothing we can do at this point
    }
  }
}

export const logger = {
  debug(message: string, meta?: Record<string, unknown>): void {
    log("debug", message, meta);
  },
  info(message: string, meta?: Record<string, unknown>): void {
    log("info", message, meta);
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    log("warn", message, meta);
  },
  error(message: string, meta?: Record<string, unknown>): void {
    log("error", message, meta);
  },
  setLogLevel,
};
