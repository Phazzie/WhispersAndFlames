'use server';

/**
 * @fileOverview This file defines the Genkit flow for the "Dr. Ember" agent,
 * which generates clinical-style notes with personality based on a completed session.
 */

import { z } from 'genkit';

import { ai } from '@/ai/genkit';
import { DR_EMBER_IDENTITY, DR_EMBER_CRAFT_RAILS } from '@/ai/personas';

import { sanitizeInput, validateSpicyLevel, validateCategories } from './shared-utils';

const TranscriptRoundSchema = z.object({
  question: z.string().describe('The question asked in this round.'),
  answers: z
    .array(z.string())
    .describe('All players answers to this question, one entry per player who answered.'),
});

const TherapistNotesInputSchema = z.object({
  rounds: z
    .array(TranscriptRoundSchema)
    .describe('Session transcript: each question with every player answer attached.'),
  categories: z.array(z.string()).describe('The categories selected for the session.'),
  spicyLevel: z
    .string()
    .describe('The final spicy level chosen for the session (Mild, Medium, Hot, Extra-Hot).'),
  playerCount: z.number().describe('The number of players in the session (2).'),
});

export type TherapistNotesInput = z.infer<typeof TherapistNotesInputSchema>;

const TherapistNotesOutputSchema = z.object({
  notes: z
    .string()
    .describe(
      'Clinical-style notes written by Dr. Ember with professional terminology but playful tone.'
    ),
});

export type TherapistNotesOutput = z.infer<typeof TherapistNotesOutputSchema>;

function sanitizeRounds(rounds: TherapistNotesInput['rounds']): TherapistNotesInput['rounds'] {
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

export async function generateTherapistNotes(
  input: TherapistNotesInput
): Promise<TherapistNotesOutput> {
  const sanitizedInput = {
    rounds: sanitizeRounds(input.rounds),
    categories: validateCategories(input.categories),
    spicyLevel: validateSpicyLevel(input.spicyLevel),
    playerCount: 2,
  };

  return therapistNotesFlow(sanitizedInput);
}

const prompt = ai.definePrompt({
  name: 'drEmberNotesPrompt',
  input: { schema: TherapistNotesInputSchema },
  output: { schema: TherapistNotesOutputSchema },
  prompt: `${DR_EMBER_IDENTITY}

YOUR UNBREAKABLE RULES

${DR_EMBER_CRAFT_RAILS}

1.  **Find Common Ground**: Your notes MUST focus on topics, desires, or feelings that were mentioned or hinted at by ALL {{playerCount}} players.
2.  **Ignore Solo Topics**: If only one person mentioned an interest, it MUST NOT appear in the notes. Discuss only shared ground.
3.  Stay observational and warm; do not prescribe unilateral desires as homework.

Your Task:
Analyze this session of "Whispers and Flames" and write your clinical notes. These should sound like real therapy notes but with personality—professional language used playfully, genuine insights delivered with a knowing smile. Only discuss interests both partners expressed or hinted at.

Session Data:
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

Your Writing Style:
- Use therapy jargon playfully ("Patient exhibits heightened receptivity to...", "Notable patterns of attachment emerged...")
- Be observational and insightful, not prescriptive about one-sided interests
- Maintain a warm, slightly cheeky tone—like a therapist who genuinely enjoys their work
- Identify patterns, defenses, breakthroughs, and areas of shared vulnerability
- 3-4 well-structured paragraphs

Required Format:

**Session Overview:** [1-2 sentences summarizing the session tone and context]

**Key Observations:**
- [Bullet point about emotional dynamics present for both]
- [Bullet point about communication patterns both showed]
- [Bullet point about areas of mutual resonance]

**Clinical Impression:** [A paragraph analyzing the deeper shared patterns, using professional language playfully. What defense mechanisms appeared on both sides? What attachment styles showed up together? What moments of genuine mutual vulnerability occurred?]

**Recommendations:** [Playful, concrete suggestions for continued exploration of shared interests only. Frame as clinical recommendations but keep them warm and actionable.]

Now, generate Dr. Ember's session notes based on the provided data.
`,
});

const therapistNotesFlow = ai.defineFlow(
  {
    name: 'therapistNotesFlow',
    inputSchema: TherapistNotesInputSchema,
    outputSchema: TherapistNotesOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Therapist notes generation returned no output');
    }
    return output;
  }
);
