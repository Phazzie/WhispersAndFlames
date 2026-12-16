import type { GameRound, GameState } from '@/lib/game-types';

export type ProjectedGameRound = GameRound & {
  /** Player ids who have submitted this round. Present when partner answer text is withheld. */
  submittedPlayerIds?: string[];
};

export type ProjectedGameState = Omit<GameState, 'gameRounds'> & {
  gameRounds: ProjectedGameRound[];
};

/**
 * Derive the game view for one authenticated player.
 * Partner answer text is withheld until every player in the room has answered
 * that round (or the session has reached summary).
 */
export function projectGameForViewer(game: GameState, viewerId: string): ProjectedGameState {
  const playerCount = game.players.length;
  const revealAll = game.step === 'summary';

  const gameRounds: ProjectedGameRound[] = (game.gameRounds ?? []).map((round) => {
    const submittedPlayerIds = Object.keys(round.answers ?? {});
    const roundComplete = playerCount > 0 && submittedPlayerIds.length >= playerCount;

    if (revealAll || roundComplete) {
      return {
        question: round.question,
        answers: { ...round.answers },
      };
    }

    const ownAnswer = round.answers?.[viewerId];
    const answers: Record<string, string> = {};
    if (typeof ownAnswer === 'string') {
      answers[viewerId] = ownAnswer;
    }

    return {
      question: round.question,
      answers,
      submittedPlayerIds: [...submittedPlayerIds].sort((a, b) => a.localeCompare(b)),
    };
  });

  return {
    ...game,
    gameRounds,
  };
}
