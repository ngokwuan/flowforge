import { describe, expect, it } from 'vitest';
import { matchesCron } from './cron-matcher.js';

describe('matchesCron', () => {
  it('matches every minute wildcard', () => {
    const res = matchesCron('* * * * *', new Date('2026-12-05T08:15:00Z'), 'UTC');
    expect(res).toEqual({ matched: true, minuteKey: '2026-12-05T08:15' });
  });

  it('matches step intervals like */5', () => {
    expect(
      matchesCron('*/5 * * * *', new Date('2026-12-05T08:15:00Z'), 'UTC').matched,
    ).toBe(true);
    expect(
      matchesCron('*/5 * * * *', new Date('2026-12-05T08:17:00Z'), 'UTC').matched,
    ).toBe(false);
  });

  it('respects timezones when evaluating hour and day', () => {
    // 2026-12-05T02:00:00Z = 09:00 in Asia/Ho_Chi_Minh (UTC+7, Saturday)
    const utcDate = new Date('2026-12-05T02:00:00Z');
    expect(matchesCron('0 9 * * *', utcDate, 'Asia/Ho_Chi_Minh')).toEqual({
      matched: true,
      minuteKey: '2026-12-05T09:00',
    });
    expect(matchesCron('0 9 * * *', utcDate, 'UTC').matched).toBe(false);
  });

  it('matches weekday ranges and Sunday 0 or 7', () => {
    // 2026-12-06 is Sunday, 2026-12-07 is Monday
    const sunday = new Date('2026-12-06T00:00:00Z');
    const monday = new Date('2026-12-07T09:00:00Z');

    expect(matchesCron('0 0 * * 0', sunday, 'UTC').matched).toBe(true);
    expect(matchesCron('0 0 * * 7', sunday, 'UTC').matched).toBe(true);
    expect(matchesCron('0 9 * * 1-5', monday, 'UTC').matched).toBe(true);
    expect(matchesCron('0 0 * * 1-5', sunday, 'UTC').matched).toBe(false);
  });

  it('returns false for malformed expressions', () => {
    expect(
      matchesCron('bad cron', new Date('2026-12-05T00:00:00Z'), 'UTC').matched,
    ).toBe(false);
  });
});
