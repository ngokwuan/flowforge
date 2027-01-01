const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface ZonedDateParts {
  minute: number;
  hour: number;
  dayOfMonth: number;
  month: number;
  dayOfWeek: number;
  minuteKey: string;
}

export function getZonedDateParts(
  date: Date,
  timeZone = 'UTC',
): ZonedDateParts {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
  } catch {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    });
  }

  const parts = formatter.formatToParts(date);
  const byType = new Map(parts.map((p) => [p.type, p.value]));

  const year = byType.get('year') ?? '1970';
  const monthStr = byType.get('month') ?? '01';
  const dayStr = byType.get('day') ?? '01';
  const hourStr = byType.get('hour') ?? '00';
  const minuteStr = byType.get('minute') ?? '00';
  const weekdayStr = byType.get('weekday') ?? 'Sun';

  return {
    minute: Number(minuteStr),
    hour: Number(hourStr),
    dayOfMonth: Number(dayStr),
    month: Number(monthStr),
    dayOfWeek: WEEKDAY_MAP[weekdayStr] ?? 0,
    minuteKey: `${year}-${monthStr}-${dayStr}T${hourStr}:${minuteStr}`,
  };
}

function parseIntStrict(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  return Number(raw);
}

function matchesToken(
  token: string,
  value: number,
  min: number,
  max: number,
  isWeekday: boolean,
): boolean {
  const [rangePart, stepPart] = token.split('/');
  if (token.split('/').length > 2) return false;

  const step = stepPart !== undefined ? parseIntStrict(stepPart) : 1;
  if (step === null || step <= 0) return false;

  let start: number;
  let end: number;

  if (rangePart === '*') {
    start = min;
    end = max;
  } else if (rangePart.includes('-')) {
    const bounds = rangePart.split('-');
    if (bounds.length !== 2) return false;
    const a = parseIntStrict(bounds[0]);
    const b = parseIntStrict(bounds[1]);
    if (a === null || b === null || a > b) return false;
    start = a;
    end = b;
  } else {
    const exact = parseIntStrict(rangePart);
    if (exact === null) return false;
    if (stepPart !== undefined) {
      start = exact;
      end = max;
    } else {
      const normalized = isWeekday && exact === 7 ? 0 : exact;
      return normalized >= min && normalized <= max && normalized === value;
    }
  }

  for (let current = start; current <= end; current += step) {
    const normalized = isWeekday && current === 7 ? 0 : current;
    if (normalized === value) return true;
  }
  return false;
}

export function matchesCronField(
  field: string,
  value: number,
  min: number,
  max: number,
  isWeekday = false,
): boolean {
  const tokens = field.split(',');
  return tokens.some((token) =>
    matchesToken(token.trim(), value, min, max, isWeekday),
  );
}

export function matchesCron(
  expr: string,
  date: Date,
  timeZone = 'UTC',
): { matched: boolean; minuteKey: string } {
  const parts = expr.trim().split(/\s+/);
  const zoned = getZonedDateParts(date, timeZone);

  if (parts.length !== 5) {
    return { matched: false, minuteKey: zoned.minuteKey };
  }

  const [minField, hourField, domField, monthField, dowField] = parts;
  const matched =
    matchesCronField(minField, zoned.minute, 0, 59) &&
    matchesCronField(hourField, zoned.hour, 0, 23) &&
    matchesCronField(domField, zoned.dayOfMonth, 1, 31) &&
    matchesCronField(monthField, zoned.month, 1, 12) &&
    matchesCronField(dowField, zoned.dayOfWeek, 0, 7, true);

  return { matched, minuteKey: zoned.minuteKey };
}
