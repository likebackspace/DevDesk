import { describe, expect, it } from 'vitest';
import { nextRevisionSchedule } from '../services/common.js';
import { validatePasswordPolicy } from '../utils/auth.js';

describe('password policy', () => {
  it('accepts strong passwords', () => {
    expect(validatePasswordPolicy('Demo@12345')).toBe(true);
  });
  it('rejects weak passwords', () => {
    expect(validatePasswordPolicy('password')).toBe(false);
    expect(validatePasswordPolicy('Password1')).toBe(false);
  });
});

describe('spaced repetition', () => {
  it('schedules easy reviews further out', () => {
    const base = { intervalDays: 3, easeFactor: 2.5, repetitions: 2 };
    const easy = nextRevisionSchedule('easy', base);
    const hard = nextRevisionSchedule('need_revision', base);
    expect(easy.intervalDays).toBeGreaterThan(hard.intervalDays);
    expect(hard.repetitions).toBe(0);
  });
});
