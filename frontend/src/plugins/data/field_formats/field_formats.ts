export type FormatFn = (value: unknown) => string;

export class FieldFormatRegistry {
  private formats = new Map<string, FormatFn>();

  constructor() {
    this.registerDefaults();
  }

  register(id: string, fn: FormatFn): void {
    this.formats.set(id, fn);
  }

  format(value: unknown, formatId: string): string {
    const fn = this.formats.get(formatId);
    if (!fn) {
      return String(value);
    }
    return fn(value);
  }

  getFormats(): string[] {
    return Array.from(this.formats.keys());
  }

  private registerDefaults(): void {
    // Number format: use locale-specific formatting
    this.register('number', (value: unknown) => {
      const num = Number(value);
      if (isNaN(num)) return String(value);
      return num.toLocaleString('en-US');
    });

    // Bytes format: convert to appropriate unit (B, KB, MB, GB, TB)
    this.register('bytes', (value: unknown) => {
      let bytes = Number(value);
      if (isNaN(bytes)) return String(value);

      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      let unitIndex = 0;

      while (bytes >= 1024 && unitIndex < units.length - 1) {
        bytes /= 1024;
        unitIndex++;
      }

      // Round to 2 decimal places, then format
      const rounded = Math.round(bytes * 100) / 100;
      return `${rounded} ${units[unitIndex]}`;
    });

    // Percent format: multiply by 100 and add %
    this.register('percent', (value: unknown) => {
      const num = Number(value);
      if (isNaN(num)) return String(value);
      return Math.round(num * 100) + '%';
    });

    // Date format: ISO format without milliseconds
    this.register('date', (value: unknown) => {
      try {
        const date = new Date(value as string | number);
        if (isNaN(date.getTime())) return String(value);
        return date.toISOString().replace('T', ' ').replace(/\.\d+Z$/, '');
      } catch {
        return String(value);
      }
    });

    // Duration format: convert milliseconds to readable format
    this.register('duration', (value: unknown) => {
      let ms = Number(value);
      if (isNaN(ms)) return String(value);

      // Handle negative values
      const isNegative = ms < 0;
      ms = Math.abs(ms);

      if (ms < 1000) {
        return (isNegative ? '-' : '') + Math.round(ms) + 'ms';
      }

      let seconds = Math.round(ms / 1000);
      if (seconds < 60) {
        return (isNegative ? '-' : '') + seconds + 's';
      }

      let minutes = Math.floor(seconds / 60);
      seconds = seconds % 60;
      if (minutes < 60) {
        if (seconds === 0) {
          return (isNegative ? '-' : '') + minutes + 'm';
        }
        return (isNegative ? '-' : '') + minutes + 'm ' + seconds + 's';
      }

      let hours = Math.floor(minutes / 60);
      minutes = minutes % 60;
      if (minutes === 0) {
        return (isNegative ? '-' : '') + hours + 'h';
      }
      return (isNegative ? '-' : '') + hours + 'h ' + minutes + 'm';
    });

    // String format: just convert to string
    this.register('string', (value: unknown) => {
      return String(value);
    });

    // Boolean format: convert to string
    this.register('boolean', (value: unknown) => {
      return String(value);
    });

    // IP format: just convert to string
    this.register('ip', (value: unknown) => {
      return String(value);
    });
  }
}
