/**
 * Shared utilities for AI flows
 * Provides input validation and sanitization to prevent prompt injection
 */

import { z } from 'zod';

import { CATEGORY_NAMES } from '@/lib/constants';

/** Nested Q→answers round used by Scribe and Dr. Ember. */
export const TranscriptRoundSchema = z.object({
  question: z.string().describe('The question asked in this round.'),
  answers: z
    .array(z.string())
    .describe('All players answers to this question, one entry per player who answered.'),
});

export type TranscriptRoundInput = z.infer<typeof TranscriptRoundSchema>;

/**
 * Sanitize user input to prevent prompt injection attacks
 * Removes or escapes characters that could be used to manipulate AI prompts
 */
export function sanitizeInput(input: string, maxLength = 1000): string {
  if (typeof input !== 'string') {
    return '';
  }

  // Trim and limit length
  let sanitized = input.trim().slice(0, maxLength);

  // Remove potentially dangerous characters and patterns
  // We remove angle brackets, backslashes, and common injection patterns
  sanitized = sanitized
    .replace(/[<>]/g, '') // Remove angle brackets (prevents all HTML/XML tags)
    .replace(/\\/g, '') // Remove backslashes
    .replace(/\{\{.*?\}\}/g, '') // Remove Handlebars template syntax
    .replace(/\$\{.*?\}/g, '') // Remove template literals
    .replace(/javascript:/gi, '') // Remove JavaScript protocol
    .replace(/data:/gi, '') // Remove data: protocol
    .replace(/vbscript:/gi, '') // Remove VBScript protocol
    .trim();

  // Remove event handlers in a loop to catch all cases (including those formed after other replacements)
  let previousLength = 0;
  while (previousLength !== sanitized.length) {
    previousLength = sanitized.length;
    sanitized = sanitized.replace(/on\w+\s*=/gi, '');
  }

  return sanitized;
}

/**
 * Sanitize nested session rounds before they reach an AI prompt.
 */
export function sanitizeTranscriptRounds(
  rounds: TranscriptRoundInput[] | undefined
): TranscriptRoundInput[] {
  if (!Array.isArray(rounds)) return [];

  return rounds
    .map((round) => ({
      question: sanitizeInput(round.question ?? '', 500),
      answers: (Array.isArray(round.answers) ? round.answers : [])
        .filter((answer) => typeof answer === 'string' && answer.trim().length > 0)
        .map((answer) => sanitizeInput(answer, 1000))
        .filter((answer) => answer.length > 0)
        .slice(0, 4),
    }))
    .filter((round) => round.question.length > 0 && round.answers.length > 0)
    .slice(0, 20);
}

/**
 * Sanitize an array of strings
 */
export function sanitizeArray(arr: string[], maxLength = 500): string[] {
  if (!Array.isArray(arr)) {
    return [];
  }

  return arr
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => sanitizeInput(item, maxLength))
    .filter((item) => item.length > 0)
    .slice(0, 20); // Limit array size to prevent abuse
}

/**
 * Validate and sanitize spicy level input
 */
export function validateSpicyLevel(level: string): 'Mild' | 'Medium' | 'Hot' | 'Extra-Hot' {
  const validLevels = ['Mild', 'Medium', 'Hot', 'Extra-Hot'] as const;
  const sanitized = sanitizeInput(level, 20);

  if ((validLevels as readonly string[]).includes(sanitized)) {
    return sanitized as 'Mild' | 'Medium' | 'Hot' | 'Extra-Hot';
  }

  // Default to Mild if invalid
  return 'Mild';
}

/**
 * Validate and sanitize category input
 */
export function validateCategories(categories: string[]): string[] {
  const validCategories = CATEGORY_NAMES;

  const sanitized = sanitizeArray(categories, 100);

  // Only return categories that are in the valid list
  return sanitized.filter((cat) =>
    validCategories.some((valid) => valid.toLowerCase() === cat.toLowerCase())
  );
}

/**
 * Create a safe timeout wrapper for AI operations
 */
export async function withAITimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operationName: string
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${operationName} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}
