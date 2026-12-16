import type { GameRound } from '@/lib/game-types';

export type TranscriptRound = {
  question: string;
  answers: string[];
};

/**
 * Build a nested Q→answers transcript for AI debrief flows.
 * Answers are sorted by player id so Object.values insertion order cannot
 * reshuffle which partner's text sits under a question.
 */
export function gameRoundsToTranscript(rounds: GameRound[]): TranscriptRound[] {
  if (!Array.isArray(rounds)) return [];

  return rounds
    .filter((round) => typeof round?.question === 'string' && round.question.trim().length > 0)
    .map((round) => {
      const answersRecord = round.answers ?? {};
      const answers = Object.keys(answersRecord)
        .sort((a, b) => a.localeCompare(b))
        .map((playerId) => answersRecord[playerId])
        .filter((answer): answer is string => typeof answer === 'string')
        .map((answer) => answer.trim())
        .filter((answer) => answer.length > 0);

      return {
        question: round.question.trim(),
        answers,
      };
    })
    .filter((round) => round.answers.length > 0)
    .slice(0, 20);
}
