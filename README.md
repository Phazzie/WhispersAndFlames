# Whispers and Flames

An intimate conversation game for couples, dressed as a classified case file. Two or three
"agents" sign in, pull the files they want opened (categories), set a security clearance (how
spicy), and give sealed statements to Ember, the AI handler. Nothing is declassified until
everyone has talked. At the end Ember writes the debrief, hands out commendations, and Dr. Ember
adds privileged clinical notes. Can also be played on one device, passed between players.

## 🔥 Overview

Whispers and Flames creates a safe, private space for couples to explore their relationship through thoughtful, context-aware questions. Players select categories and "spicy levels," then answer AI-generated questions designed to spark meaningful conversations.

### ✨ Key Features

- **AI-Powered Questions**: Contextual questions that adapt to your choices and conversation flow
- **Personality-Driven Achievements**: Unlock playful achievements with descriptions that match our witty, intimate tone:
  - 🏆 **Heart-Thrower**: "Lobbed their heart into the ring and it stuck — brave, bright, and beautifully unignorable."
  - 🎨 **Plot-Twist Picasso**: "Painted the conversation with a left-field brushstroke — deliciously unpredictable."
  - 😉 **Telepathic Wink**: "Finished each other's sentences like a psychic sitcom — eerie, delightful, and slightly illegal in three states."
- **Therapist's Notes**: Get insights from "Dr. Ember" with professional observations delivered with playful wit
- **Visual Memories**: AI-generated abstract art based on your session's emotional themes
- **Chaos Mode**: Random spicy level upgrades for the adventurous

## 🚀 Quick Start

### Prerequisites

- Node.js 22.x (we recommend using [nvm](https://github.com/nvm-sh/nvm))
- npm or yarn

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Phazzie/WhispersAndFlames.git
   cd WhispersAndFlames
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Set up environment variables:

   ```bash
   cp .env.example .env.local
   ```

   Edit `.env.local` and add your XAI API key:

   ```
   XAI_API_KEY=your_xai_api_key_here
   NEXT_PUBLIC_APP_URL=http://localhost:9002
   NODE_ENV=development
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:9002](http://localhost:9002) in your browser

## 📦 Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS with shadcn/ui components
- **Backend**: PostgreSQL or in-memory storage with session-based authentication
- **AI**: xAI Grok via Genkit
- **Testing**: Vitest (unit/integration), Playwright (e2e)
- **Linting**: ESLint + Prettier

## 🛠️ Development Scripts

```bash
# Development
npm run dev              # Start dev server on port 9002
npm run build            # Build for production
npm start                # Start production server

# Code Quality
npm run typecheck        # Run TypeScript type checking
npm run lint             # Run ESLint
npm run lint:fix         # Fix ESLint issues automatically
npm run format           # Format code with Prettier

# Testing
npm run test             # Run unit/integration tests
npm run test:ui          # Run tests with Vitest UI
npm run test:coverage    # Run tests with coverage report
npm run test:e2e         # Run Playwright e2e tests

# AI Development (Genkit)
npm run genkit:dev       # Start Genkit developer UI
npm run genkit:watch     # Start Genkit with watch mode
```

## 🔐 Environment Variables

| Variable                            | Required | Default                 | Description                                                           |
| ----------------------------------- | -------- | ----------------------- | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes      | -                       | Clerk publishable key (dashboard.clerk.com); needed at build time too |
| `CLERK_SECRET_KEY`                  | Yes      | -                       | Clerk secret key; validated at startup                                |
| `XAI_API_KEY`                       | Yes      | -                       | xAI API key (console.x.ai)                                            |
| `DATABASE_URL`                      | No       | -                       | Postgres connection string                                            |
| `DISABLE_DATABASE`                  | No       | `false`                 | Set to `true` to force in-memory storage                              |
| `CRON_SECRET`                       | If DB    | —                       | Bearer token for `/api/cron/cleanup`; the route 403s without it       |
| `NODE_ENV`                          | No       | `development`           | Environment mode                                                      |
| `NEXT_PUBLIC_APP_URL`               | No       | `http://localhost:9002` | Public app URL                                                        |
| `XAI_IMAGE_MODEL`                   | No       | `grok-2-image`          | xAI image model for Exhibits; falls back to a labelled placeholder    |

## 🧪 Testing

The project includes comprehensive test coverage:

- **Unit Tests**: Environment validation, utilities, rate limiting
- **Integration Tests**: Game services, auth services, database adapters
- **E2E Tests**: User flows, error handling, accessibility

Run specific test suites:

```bash
npm run test              # All unit/integration tests
npm run test:e2e          # End-to-end tests only
npm run test:coverage     # Generate coverage report
```

### End-to-end tests (no real keys needed)

`npm run test:e2e` starts `next dev` with `E2E_FAKE_SERVICES=1`, which swaps Clerk for a
cookie-based fake user and swaps Grok and the image API for canned answers (see `e2e/fakes/`).
`next.config.mjs` refuses to build with that flag in production. The suite plays a full
two-device game, a full one-device game, a bad room code, a stranger trying to open someone
else's room, and the signed-out redirect. In a sandbox with its own Chromium, set
`PW_CHROMIUM_PATH=/path/to/chromium`.

## 🚢 Deployment

### Vercel (Recommended)

The easiest way to deploy this Next.js app. **Zero configuration required!**

**Quick Start:**

1. Push to GitHub
2. Import to Vercel: https://vercel.com/new
3. Add environment variables (see `.env.vercel`)
4. Deploy! 🚀

**Documentation:**

- **[VERCEL_DEPLOYMENT.md](./docs/archive/VERCEL_DEPLOYMENT.md)** - Complete Vercel deployment guide
- **[.env.vercel](./.env.vercel)** - Environment variables template

**Cost:** Free tier available, Pro starts at $20/month

### Docker + Digital Ocean (Alternative)

For those who prefer containerized deployments with full control.

**Quick Start:**

```bash
# Test locally with Docker
docker-compose --env-file .env.docker up --build

# Deploy to Digital Ocean (via dashboard)
# See: https://cloud.digitalocean.com/apps
```

**Documentation:**

- **[DOCKER.md](./DOCKER.md)** - Docker setup, local testing, troubleshooting
- **[.do/deploy.md](./.do/deploy.md)** - Complete Digital Ocean deployment guide
- **[DEPLOY.md](./DEPLOY.md)** - Alternative deployment options

**Cost:** Starting at ~$12/month (app + database)

## 📊 Architecture

### Project Structure

```
src/
├── app/              # Next.js app router pages
│   ├── game/        # Game flow pages and actions
│   ├── profile/     # User profile page
│   └── api/         # API routes (health check)
├── components/      # React components
│   └── ui/          # shadcn/ui components
├── lib/             # Utilities and types
│   ├── constants.ts # Game constants
│   ├── env.ts       # Environment validation
│   ├── game-types.ts # Type definitions
│   ├── storage.ts   # Storage interface
│   ├── storage-adapter.ts # Storage adapter
│   ├── storage-memory.ts # In-memory storage
│   ├── storage-pg.ts # PostgreSQL storage
│   └── utils/       # Utility functions
├── ai/              # AI flows and prompts (DO NOT MODIFY)
│   └── flows/       # Genkit AI flows
└── middleware.ts    # Security headers middleware
```

### Security Features

- **Rate Limiting**: 30 requests per minute per IP (in-memory)
- **Security Headers**: X-Frame-Options, Referrer-Policy, CSP
- **Input Validation**: Zod schema validation on all API routes
- **Environment Validation**: Type-safe environment configuration
- **Session-Based Auth**: HTTP-only cookies with 7-day expiration

## ✅ Couples MVP Definition of Done

Ship gate for the intended two-player game (Dec 2026):

| Check                      | Done when                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| Nested AI transcript       | Scribe and Dr. Ember receive `{ question, answers[] }` rounds (no flatMap `@index` pairing)       |
| Shared-interest debrief    | Ember report and Dr. Ember omit one-sided topics                                                  |
| Session length             | Players pick 2–4 questions per shared category; progress totals match                             |
| Sealed answers on the wire | GET strips partner answer text until the round is complete                                        |
| Two-player rooms           | Join rejects a third player; lobby capacity shows `/2`                                            |
| Quality                    | Unit + e2e green; typecheck and lint clean; create/join/ready/reveal/one-device still work        |
| Ops                        | Production `DATABASE_URL` + `CRON_SECRET`; real two-device Clerk click-through; one Exhibit paint |

See `PROGRESS.md` for the live status table on the current branch.

## ⚠️ Known Limitations

What's still rough (Dec 2026):

- Real image generation (Exhibits) has only been tested against a fake. If the xAI image model
  name is wrong or the key lacks image access, players see a labelled placeholder painting.
- Production must have `DATABASE_URL` (and `CRON_SECRET` for nightly cleanup). Without
  `DATABASE_URL`, each serverless instance keeps its own in-memory games, so a partner may get
  "Room not found".
- The production Content-Security-Policy now allows inline scripts (Next.js needs them on
  prerendered pages). Moving to per-request nonces would be stricter.
- Category descriptions are short and generic compared with the rest of the copy.
- Consent-gated theme ballots, per-action endpoints, and trio rooms are intentionally later.

- **Storage**: Data resets on restart when using in-memory storage
- **Database Troubleshooting**: If experiencing database issues, set `DISABLE_DATABASE=true` to temporarily use in-memory storage
- **Sessions**: Session-based authentication (stored in memory)
- **Scaling**: No horizontal scaling support - single instance only
- **Rate Limiting**: Per-instance only (not distributed)
- **Real-time Updates**: Uses polling (2-second intervals) instead of WebSockets

## 📝 Contributing

1. Ensure all tests pass: `npm run test`
2. Check types: `npm run typecheck`
3. Lint your code: `npm run lint:fix`
4. Format code: `npm run format`
5. Pre-commit hooks will run automatically

## 📄 License

This project is private and proprietary.

## 🔗 Links

- [Changelog](./CHANGELOG.md)
- [Deployment Guide](./DEPLOY.md)
- [Agent Instructions](./agents.md)

---

Made with 🔥 and 💬 by the Whispers and Flames team
