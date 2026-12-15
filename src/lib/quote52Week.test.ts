import { describe, expect, it } from 'vitest';
import { profileYearLow } from '../../supabase/functions/stock-data/quote52Week';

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
});
