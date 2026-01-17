// Debug logger for ichimatsu.vim

let logFilePath: string | null = null;

/**
 * Set log file path
 */
export function setLogFile(path: string | null): void {
  logFilePath = path;

  // Create directory if it doesn't exist
  if (path) {
    try {
      const dir = path.substring(0, path.lastIndexOf("/"));
      if (dir) {
        Deno.mkdirSync(dir, { recursive: true });
      }
    } catch {
      // Ignore errors
    }
  }
}

/**
 * Get current log file path
 */
export function getLogFile(): string | null {
  return logFilePath;
}

/**
 * Log a message
 */
export function log(
  level: string,
  message: string,
  data?: unknown,
): void {
  if (!logFilePath) return;

  try {
    const logEntry: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      level,
      message,
    };
    if (data !== undefined) {
      logEntry.data = data;
    }
    const line = JSON.stringify(logEntry) + "\n";
    Deno.writeTextFileSync(logFilePath, line, { append: true });
  } catch {
    // Silently fail
  }
}

/**
 * Convenience functions
 */
export function debug(message: string, data?: unknown): void {
  log("debug", message, data);
}

export function info(message: string, data?: unknown): void {
  log("info", message, data);
}

export function warn(message: string, data?: unknown): void {
  log("warn", message, data);
}

export function error(message: string, data?: unknown): void {
  log("error", message, data);
}
