import { describe, expect, it } from 'vitest';

import { projectGameForViewer } from '@/lib/game-projection';
import type { GameState } from '@/lib/game-types';

function baseGame(overrides: Partial<GameState> = {}): GameState {
  return {
    step: 'game',
    players: [
      { id: 'alice', name: 'Alice', isReady: false, email: '', selectedCategories: [] },
      { id: 'bob', name: 'Bob', isReady: false, email: '', selectedCategories: [] },
    ],
    playerIds: ['alice', 'bob'],
    hostId: 'alice',
    gameMode: 'online',
    commonCategories: ['Hidden Attractions'],
    finalSpicyLevel: 'Mild',
    chaosMode: false,
    gameRounds: [],
    currentQuestion: 'Q1',
    currentQuestionIndex: 1,
    totalQuestions: 2,
    summary: '',
    imageGenerationCount: 0,
    roomCode: 'ABC123',
    ...overrides,
  };
}

describe('projectGameForViewer', () => {
  it('omits partner answer text mid-round while exposing submittedPlayerIds', () => {
    const game = baseGame({
      gameRounds: [
        {
          question: 'What do you want to try?',
          answers: { alice: 'Sunday mornings' },
        },
      ],
    });

    const forAlice = projectGameForViewer(game, 'alice');
    expect(forAlice.gameRounds[0].answers).toEqual({ alice: 'Sunday mornings' });
    expect(forAlice.gameRounds[0].submittedPlayerIds).toEqual(['alice']);
    expect(JSON.stringify(forAlice)).not.toContain('being tied up');

    const forBob = projectGameForViewer(game, 'bob');
    expect(forBob.gameRounds[0].answers).toEqual({});
    expect(forBob.gameRounds[0].submittedPlayerIds).toEqual(['alice']);
    expect(JSON.stringify(forBob)).not.toContain('Sunday mornings');
  });

  it('returns both answers once the round is complete', () => {
    const game = baseGame({
      gameRounds: [
        {
          question: 'What do you want to try?',
          answers: { alice: 'Sunday mornings', bob: 'being tied up' },
        },
      ],
    });

    const forAlice = projectGameForViewer(game, 'alice');
    expect(forAlice.gameRounds[0].answers).toEqual({
      alice: 'Sunday mornings',
      bob: 'being tied up',
    });
    expect(forAlice.gameRounds[0].submittedPlayerIds).toBeUndefined();
  });

  it('reveals all answers on the summary step even if counts look incomplete', () => {
    const game = baseGame({
      step: 'summary',
      gameRounds: [
        {
          question: 'Orphan round',
          answers: { alice: 'only alice' },
        },
      ],
    });

    const forBob = projectGameForViewer(game, 'bob');
    expect(forBob.gameRounds[0].answers).toEqual({ alice: 'only alice' });
  });
});
