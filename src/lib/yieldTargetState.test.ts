import { describe, expect, it } from 'vitest';
import { readYieldTarget, withYieldTarget } from './yieldTargetState';

describe('the current analysis yield target', () => {
  it('keeps a chosen target when the page restarts', () => {
    const updated = withYieldTarget(new URLSearchParams(), 7.5);
    expect(readYieldTarget(new URLSearchParams(updated.toString()))).toBe(7.5);
  });

  it('uses 5% only when there is no valid target', () => {
    for (const raw of ['', 'NaN', 'Infinity', '0', '11', '6.2']) {
      expect(readYieldTarget(new URLSearchParams({ yield: raw }))).toBe(5);
    }
    expect(readYieldTarget(new URLSearchParams())).toBe(5);
    expect(readYieldTarget(new URLSearchParams('yield=1'))).toBe(1);
    expect(readYieldTarget(new URLSearchParams('yield=10'))).toBe(10);
  });

  it('preserves other return parameters without mutating them', () => {
    const current = new URLSearchParams('checkout=success&session_id=example');
    const updated = withYieldTarget(current, 8);
    expect(updated.get('checkout')).toBe('success');
    expect(updated.get('session_id')).toBe('example');
    expect(current.has('yield')).toBe(false);
    expect(readYieldTarget(updated)).toBe(8);
  });
});