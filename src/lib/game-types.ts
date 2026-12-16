import type {
  generateQuestionAction,
  analyzeAndSummarizeAction,
  generateTherapistNotesAction,
  generateVisualMemoryAction,
} from '@/app/game/actions';

import type { SPICY_LEVELS } from './constants';

export type GameStep = 'lobby' | 'categories' | 'spicy' | 'game' | 'summary';
export type SpicyLevel = (typeof SPICY_LEVELS)[number];
export type Player = {
  id: string;
  name: string;
  isReady: boolean;
  email: string;
  selectedCategories: string[];
  selectedSpicyLevel?: SpicyLevel['name'];
};
export type GameRound = {
  question: string;
  answers: Record<string, string>;
  /** Projection-only: who has submitted when partner answer text is withheld. */
  submittedPlayerIds?: string[];
};
export type GameMode = 'online' | 'local'; // online = multi-device, local = single-device

export type GameState = {
  step: GameStep;
  players: Player[];
  playerIds: string[];
  hostId: string;
  gameMode: GameMode; // Determines if game is online or local multi-player
  currentPlayerIndex?: number; // For local mode: which player's turn it is
  commonCategories: string[];
  finalSpicyLevel: SpicyLevel['name'];
  chaosMode: boolean;
  gameRounds: GameRound[];
  currentQuestion: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  /** Questions asked per shared category for this session (2–4). Locked when categories advance. */
  questionsPerCategory?: number;
  summary: string;
  visualMemories?: Array<{
    imageUrl: string;
    prompt: string;
    timestamp: number;
  }>;
  imageGenerationCount: number;
  roomCode: string;
  /**
   * ISO-8601 timestamps, not Date objects. Game state round-trips through JSON
   * — localStorage for local games, a jsonb column for online ones — so a Date
   * written here comes back as a string and any .getTime() on it would throw.
   */
  createdAt?: string;
  completedAt?: string;
};

export type RouterLike = {
  push: (href: string) => void;
};

type SharedStepHandlers = {
  roomCode: string;
  updateGameState: (newState: Partial<GameState>) => Promise<GameState | null>;
  toast: (options: {
    title: string;
    description?: string;
    variant?: 'default' | 'destructive';
    duration?: number;
  }) => void;
  router: RouterLike;
};

export type StepProps = {
  gameState: GameState;
  me: Player;
  handlers: SharedStepHandlers;
};

export type GameStepProps = Omit<StepProps, 'handlers'> & {
  handlers: SharedStepHandlers & {
    generateQuestionAction: typeof generateQuestionAction;
    analyzeAndSummarizeAction: typeof analyzeAndSummarizeAction;
  };
};

export type SpicyStepProps = Omit<StepProps, 'handlers'> & {
  handlers: SharedStepHandlers & {
    generateQuestionAction: typeof generateQuestionAction;
  };
};

export type SummaryStepProps = Omit<StepProps, 'handlers'> & {
  handlers: SharedStepHandlers & {
    generateTherapistNotesAction: typeof generateTherapistNotesAction;
    generateVisualMemoryAction: typeof generateVisualMemoryAction;
  };
};
