import { describe, it, expect, beforeEach } from 'vitest';
import { FieldFormatRegistry } from './field_formats';

describe('FieldFormatRegistry', () => {
  let registry: FieldFormatRegistry;

  beforeEach(() => {
    registry = new FieldFormatRegistry();
  });

  it('formats numbers with locale-specific thousands separators', () => {
    const result = registry.format(12345.678, 'number');
    expect(result).toBe('12,345.678');
  });

  it('formats bytes with appropriate units', () => {
    expect(registry.format(1024, 'bytes')).toBe('1 KB');
    expect(registry.format(1048576, 'bytes')).toBe('1 MB');
  });

  it('formats percent values', () => {
    const result = registry.format(0.95, 'percent');
    expect(result).toBe('95%');
  });

  it('formats dates as ISO format without milliseconds', () => {
    const result = registry.format('2024-01-15T10:30:45.123Z', 'date');
    expect(result).toContain('2024');
    expect(result).not.toContain('T');
    expect(result).not.toContain('Z');
  });

  it('formats durations in human-readable format', () => {
    expect(registry.format(5000, 'duration')).toBe('5s');
    expect(registry.format(90000, 'duration')).toBe('1m 30s');
  });

  it('falls back to String() for unknown format IDs', () => {
    const result = registry.format(12345, 'unknown_format');
    expect(result).toBe('12345');
  });
});
