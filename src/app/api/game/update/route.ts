import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import {
  MAX_REQUEST_SIZE,
  RATE_LIMIT_GAME_UPDATE,
  RATE_LIMIT_WINDOW_MS,
  MAX_ANSWER_LENGTH,
} from '@/lib/api-constants';
import { authorizeGameUpdate, GameUpdateRefusedError } from '@/lib/game-authorization';
import type { GameState, Player } from '@/lib/game-types';
import { storage } from '@/lib/storage-adapter';
import { logger } from '@/lib/utils/logger';
import { RateLimiter } from '@/lib/utils/rate-limiter';
import { sanitizeHtml, truncateInput } from '@/lib/utils/security';

const updateGameRateLimiter = new RateLimiter(RATE_LIMIT_GAME_UPDATE, RATE_LIMIT_WINDOW_MS / 60000);

const playerSchema = z.object({
  id: z.string(),
  name: z.string(),
  isReady: z.boolean(),
  email: z.string(),
  selectedCategories: z.array(z.string()),
  selectedSpicyLevel: z.enum(['Mild', 'Medium', 'Hot', 'Extra-Hot']).optional(),
});

const gameRoundSchema = z.object({
  question: z.string(),
  answers: z.record(z.string(), z.string()).default({}),
});

const visualMemorySchema = z.object({
  imageUrl: z.string(),
  prompt: z.string(),
  timestamp: z.number().int().nonnegative(),
});

const updateGameSchema = z.object({
  roomCode: z
    .string()
    .trim()
    .min(4)
    .max(64)
    .transform((value) => value.toUpperCase()),
  updates: z
    .object({
      step: z.enum(['lobby', 'categories', 'spicy', 'game', 'summary']).optional(),
      players: z.array(playerSchema).optional(),
      commonCategories: z.array(z.string()).optional(),
      finalSpicyLevel: z.enum(['Mild', 'Medium', 'Hot', 'Extra-Hot']).optional(),
      chaosMode: z.boolean().optional(),
      gameRounds: z.array(gameRoundSchema).optional(),
      currentQuestion: z.string().optional(),
      currentQuestionIndex: z.number().int().min(0).optional(),
      totalQuestions: z.number().int().min(0).optional(),
      questionsPerCategory: z.number().int().min(2).max(4).optional(),
      summary: z.string().optional(),
      visualMemories: z.array(visualMemorySchema).optional(),
      imageGenerationCount: z.number().int().min(0).optional(),
      // Set once, when the summary lands. Absent from this schema until now,
      // which — since the schema is strict — meant the end-of-game write was
      // rejected with a 400 and no completed game ever saved its summary.
      completedAt: z.string().datetime().optional(),
    })
    .strict(),
});

export async function POST(request: Request) {
  try {
    // Check request body size
    const contentLength = request.headers.get('content-length');
    if (contentLength && parseInt(contentLength) > MAX_REQUEST_SIZE) {
      return NextResponse.json(
        { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body too large' } },
        { status: 413 }
      );
    }

    // Clerk authentication. Runs before rate limiting so the limiter can key by
    // user: an IP key puts both partners behind one router in the same bucket,
    // which is the bug already fixed on the polled GET route. Safe because
    // clerkMiddleware rejects unauthenticated traffic before this handler, so
    // the limiter only ever sees authenticated requests.
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }

    // Rate limiting: 60 updates per minute per user (allows rapid gameplay)
    const rateLimit = updateGameRateLimiter.check(`game-update:${userId}`);
    if (!rateLimit.allowed) {
      const rateLimitHeaders: Record<string, string> = {};
      if (rateLimit.retryAfter !== undefined) {
        rateLimitHeaders['Retry-After'] = String(rateLimit.retryAfter);
      }
      if (rateLimit.limit !== undefined) {
        rateLimitHeaders['X-RateLimit-Limit'] = String(rateLimit.limit);
      }
      if (rateLimit.remaining !== undefined) {
        rateLimitHeaders['X-RateLimit-Remaining'] = String(rateLimit.remaining);
      }
      if (rateLimit.resetAt !== undefined) {
        rateLimitHeaders['X-RateLimit-Reset'] = String(Math.floor(rateLimit.resetAt / 1000));
      }

      return NextResponse.json(
        { error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests. Please slow down.' } },
        { status: 429, headers: rateLimitHeaders }
      );
    }

    const body = await request.json();
    const { roomCode, updates } = updateGameSchema.parse(body);

    const game = await storage.games.get(roomCode);
    if (!game) {
      logger.info('Update failed: game not found', { roomCode, userId });
      return NextResponse.json(
        { error: { code: 'GAME_NOT_FOUND', message: 'Room not found' } },
        { status: 404 }
      );
    }

    // Verify the authenticated user is a participant in this game
    const isParticipant = game.players.some((p: Player) => p.id === userId);
    if (!isParticipant) {
      logger.warn('Unauthorized game update attempt', { roomCode, userId });
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Not in this game' } },
        { status: 403 }
      );
    }

    // Field-level authorization: being in the game does not mean you may write
    // every field of it. This runs inside the storage write transaction rather
    // than here, against the row the write actually locks — authorizing against
    // the unlocked read above would let a partner's concurrent write slip
    // between the check and the update and be reverted by it.
    const updatedGame = await storage.games.update(
      roomCode,
      updates as Partial<GameState>,
      (current) => {
        const authorization = authorizeGameUpdate(current, userId, updates as Partial<GameState>);
        if (!authorization.ok) return authorization;

        // Sanitize game rounds to prevent XSS, on the authorized values.
        const sanitizedUpdates = { ...authorization.updates };
        if (authorization.updates.gameRounds && Array.isArray(authorization.updates.gameRounds)) {
          sanitizedUpdates.gameRounds = authorization.updates.gameRounds.map((round) => {
            const sanitizedAnswers: Record<string, string> = {};
            for (const [playerId, answer] of Object.entries(round.answers || {})) {
              sanitizedAnswers[playerId] = sanitizeHtml(truncateInput(answer, MAX_ANSWER_LENGTH));
            }
            return { ...round, answers: sanitizedAnswers };
          });
        }

        return { ok: true, updates: sanitizedUpdates };
      }
    );

    logger.info('Game updated successfully', { roomCode, userId });

    return NextResponse.json({ game: updatedGame }, { status: 200 });
  } catch (error) {
    if (error instanceof GameUpdateRefusedError) {
      logger.warn('Rejected unauthorized field write', { reason: error.message });
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: error.message } },
        { status: 403 }
      );
    }

    if (error instanceof z.ZodError) {
      logger.warn('Game update validation failed', { error: error.issues });
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: error.issues } },
        { status: 400 }
      );
    }

    logger.error('Failed to update game', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to update game' } },
      { status: 500 }
    );
  }
}
