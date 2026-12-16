'use server';

/**
 * @fileOverview This file defines the Genkit flow for the "Scribe" agent, which
 * analyzes a completed game session and generates a personalized summary.
 */

import { z } from 'genkit';

import { ai } from '@/ai/genkit';
import { SCRIBE_IDENTITY } from '@/ai/personas';

import { sanitizeInput, validateSpicyLevel, validateCategories } from './shared-utils';

const TranscriptRoundSchema = z.object({
  question: z.string().describe('The question asked in this round.'),
  answers: z
    .array(z.string())
    .describe('All players answers to this question, one entry per player who answered.'),
});

const AnalyzeAnswersInputSchema = z.object({
  rounds: z
    .array(TranscriptRoundSchema)
    .describe('Session transcript: each question with every player answer attached.'),
  categories: z.array(z.string()).describe('The categories selected for the session.'),
  spicyLevel: z
    .string()
    .describe('The final spicy level chosen for the session (Mild, Medium, Hot, Extra-Hot).'),
  playerCount: z.number().describe('The number of players in the session (2).'),
});

export type AnalyzeAnswersInput = z.infer<typeof AnalyzeAnswersInputSchema>;

const AnalyzeAnswersOutputSchema = z.object({
  summary: z
    .string()
    .describe(
      'A playful and encouraging summary of the session, highlighting shared themes and suggesting a next adventure.'
    ),
});

export type AnalyzeAnswersOutput = z.infer<typeof AnalyzeAnswersOutputSchema>;

function sanitizeRounds(rounds: AnalyzeAnswersInput['rounds']): AnalyzeAnswersInput['rounds'] {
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

export async function analyzeAnswersAndGenerateSummary(
  input: AnalyzeAnswersInput
): Promise<AnalyzeAnswersOutput> {
  const sanitizedInput = {
    rounds: sanitizeRounds(input.rounds),
    categories: validateCategories(input.categories),
    spicyLevel: validateSpicyLevel(input.spicyLevel),
    playerCount: 2,
  };

  return analyzeAnswersFlow(sanitizedInput);
}

const prompt = ai.definePrompt({
  name: 'scribeSummaryPrompt',
  input: { schema: AnalyzeAnswersInputSchema },
  output: { schema: AnalyzeAnswersOutputSchema },
  prompt: `${SCRIBE_IDENTITY}

Your Unbreakable Rules:
1.  **Find Common Ground**: Your entire summary MUST focus on topics, desires, or feelings that were mentioned or hinted at by ALL {{playerCount}} players.
2.  **Ignore Solo Topics**: If only one person mentioned an interest, it MUST NOT be included in the summary. Your purpose is to build on shared ground.
3.  **Offer a "Next Adventure"**: Provide one or two playful, concrete suggestions based on their identified shared interests. Frame it as an invitation, not a prescription.
4.  **Speak Directly to Them**: Address the players as a group (e.g., "What became clear is that you both...", "You both seem to enjoy...").
5.  **Maintain a Warm, Encouraging Tone**: Celebrate their vulnerability and the unique dynamic they've shared.

Session Data to Analyze:
-   Spicy Level: {{spicyLevel}}
-   Categories: {{#each categories}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
-   Number of Players: {{playerCount}}
-   Session Transcript (each question with every answer to that question):
    {{#each rounds}}
    - Q: "{{question}}"
      {{#each answers}}
      - A: "{{this}}"
      {{/each}}
    {{/each}}


Your Summary Structure:
1.  **Start with a Playful Observation**: "After an evening of whispers and flames, a few sparks really lit up the room..."
2.  **Highlight a Core Shared Theme**: "It's clear that for both of you, [Identified Theme] is a powerful source of connection."
3.  **Point out a Specific "Spark"**: "For instance, when asked about [Question], it was fascinating to see how everyone's answers touched on [Shared Concept]."
4.  **Offer a "Next Adventure"**: "Since you both seem drawn to [Shared Interest], maybe the next adventure could involve..."
5.  **End with Encouragement**: "Keep exploring that spark. It's clear there's more to discover together."

Now, generate your insightful and encouraging summary based on the provided session data.
`,
});

const analyzeAnswersFlow = ai.defineFlow(
  {
    name: 'analyzeAnswersFlow',
    inputSchema: AnalyzeAnswersInputSchema,
    outputSchema: AnalyzeAnswersOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Summary generation returned no output');
    }
    return output;
  }
);
