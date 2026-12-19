import { describe, expect, it } from 'vitest';
import {
  commercialYearLowNeedsRefresh,
  mergeRefreshedProfile,
  profileYearLow,
} from '../../supabase/functions/stock-data/quote52Week';

describe('commercial quote 52-week low', () => {
  it('uses a directly supplied 52-week low', () => {
    expect(profileYearLow({ yearLow: 41.25, range: '40-60' })).toBe(41.25);
  });

  it('reads the low end of the company profile trading range', () => {
    expect(profileYearLow({ range: '41.25-68.90' })).toBe(41.25);
    expect(profileYearLow({ range: '41.25 - 68.90' })).toBe(41.25);
  });

  it('supports an object-shaped trading range', () => {
    expect(profileYearLow({ range: { low: 41.25, high: 68.9 } })).toBe(41.25);
  });

  it('returns no value rather than inventing one', () => {
    expect(profileYearLow(null)).toBeUndefined();
    expect(profileYearLow({ range: 'not available' })).toBeUndefined();
    expect(profileYearLow({ yearLow: 0 })).toBeUndefined();
  });

  it('refreshes a commercial low saved for an earlier trading date', () => {
    expect(commercialYearLowNeedsRefresh(
      { yearLow: 40, yearLowAsOf: '2026-12-17' },
      '2026-12-18',
    )).toBe(true);
    expect(commercialYearLowNeedsRefresh(
      { yearLow: 42, yearLowAsOf: '2026-12-18' },
      '2026-12-18',
    )).toBe(false);
  });

  it('replaces the old low and records the date of the refreshed profile', () => {
    const merged = mergeRefreshedProfile(
      { name: 'Example Corp', yearLow: 40, yearLowAsOf: '2026-12-17' },
      { range: '42-68' },
      '2026-12-18',
    );
    expect(profileYearLow(merged)).toBe(42);
    expect(merged.yearLowAsOf).toBe('2026-12-18');
    expect(merged.name).toBe('Example Corp');
  });

  it('keeps an unsuccessful refresh due for another attempt', () => {
    const merged = mergeRefreshedProfile(
      { yearLow: 40, yearLowAsOf: '2026-12-17' },
      { range: 'not available' },
      '2026-12-18',
    );
    expect(commercialYearLowNeedsRefresh(merged, '2026-12-18')).toBe(true);
  });
});
