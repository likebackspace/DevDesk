import { describe, expect, it } from 'vitest';
import { validatePasswordLike } from './testUtils';

describe('client helpers', () => {
  it('validates strong password shape', () => {
    expect(validatePasswordLike('Demo@12345')).toBe(true);
    expect(validatePasswordLike('weak')).toBe(false);
  });
});
