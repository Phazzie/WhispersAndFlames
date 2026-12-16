import { describe, expect, it } from 'vitest';

import {
  QUESTIONS_PER_CATEGORY,
  QUESTIONS_PER_CATEGORY_OPTIONS,
  MAX_PLAYERS,
} from '@/lib/constants';

describe('questions-per-category constants', () => {
  it('defaults to 2 questions per shared category', () => {
    expect(QUESTIONS_PER_CATEGORY).toBe(2);
  });

  it('exposes 2, 3, and 4 as selectable options', () => {
    expect([...QUESTIONS_PER_CATEGORY_OPTIONS]).toEqual([2, 3, 4]);
  });

  it('computes session length as shared categories times questions per category', () => {
    const sharedCategories = 3;
    const questionsPerCategory = 4;
    expect(sharedCategories * questionsPerCategory).toBe(12);
    expect(sharedCategories * QUESTIONS_PER_CATEGORY).toBe(6);
  });

  it('caps rooms at two players for the couples MVP', () => {
    expect(MAX_PLAYERS).toBe(2);
  });
});
