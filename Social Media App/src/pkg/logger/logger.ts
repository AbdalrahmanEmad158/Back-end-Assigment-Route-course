type LogLevel = "error" | "debug" | "info";
type LogMetadata = Record<string, unknown>;

class Logger {
  private static instance: Logger | undefined;

  constructor() 
  // هذا هو constructor الخاص بـ Logger، ووظيفته تطبيق نمط اسمه Singleton: يعني يوجد كائن Logger واحد فقط طوال تشغيل التطبيق.
  {
    if (!Logger.instance) {
      Logger.instance = this;
    }

    return Logger.instance;
  }

  log(level: LogLevel, message: string, metadata: LogMetadata = {}): void {
    const messageObject = {
      level,
      message,
      timestamp: new Date().toISOString(),
      ...metadata,
    };

    console.log(JSON.stringify(messageObject));
  }

  error(message: string, metadata: LogMetadata = {}): void {
    this.log("error", message, metadata);
  }

  debug(message: string, metadata: LogMetadata = {}): void {
    this.log("debug", message, metadata);
  }

  info(message: string, metadata: LogMetadata = {}): void {
    this.log("info", message, metadata);
  }
}

export const logger = new Logger();
