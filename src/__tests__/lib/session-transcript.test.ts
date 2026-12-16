import { describe, expect, it } from 'vitest';

import { gameRoundsToTranscript } from '@/lib/session-transcript';

describe('gameRoundsToTranscript', () => {
  it('pairs each question with both players answers sorted by player id', () => {
    const transcript = gameRoundsToTranscript([
      {
        question: 'What do you want to try?',
        answers: { bob: 'being tied up', alice: 'Sunday mornings' },
      },
      {
        question: 'What do you already love?',
        answers: { alice: 'neck kisses', bob: 'cooking together' },
      },
    ]);

    expect(transcript).toEqual([
      {
        question: 'What do you want to try?',
        answers: ['Sunday mornings', 'being tied up'],
      },
      {
        question: 'What do you already love?',
        answers: ['neck kisses', 'cooking together'],
      },
    ]);
  });

  it('drops empty answers without shifting other rounds', () => {
    const transcript = gameRoundsToTranscript([
      {
        question: 'Q1',
        answers: { alice: 'kept', bob: '   ' },
      },
      {
        question: 'Q2',
        answers: { alice: 'second', bob: 'pair' },
      },
    ]);

    expect(transcript).toEqual([
      { question: 'Q1', answers: ['kept'] },
      { question: 'Q2', answers: ['second', 'pair'] },
    ]);
  });

  it('omits rounds with no usable answers', () => {
    expect(
      gameRoundsToTranscript([
        { question: 'Empty', answers: { alice: '', bob: '  ' } },
        { question: 'Kept', answers: { alice: 'yes' } },
      ])
    ).toEqual([{ question: 'Kept', answers: ['yes'] }]);
  });

  it('returns an empty list for non-arrays', () => {
    expect(gameRoundsToTranscript(null as unknown as [])).toEqual([]);
  });
});
