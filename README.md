# JustzRoyale

A browser-based social casino built with React and Convex. Players sign in, receive virtual coins, and play a collection of arcade and table games: horse racing, blackjack, penalty shootout, roulette, aviator, plinko, chicken road, mines, wheel, Gates of Olympus, Sweet Bonanza, plus a sports section. Coins have no real-money value.

The frontend is a Vite single-page app; all game state, balances, anti-cheat checks and leaderboards live in the Convex backend.

## Stack

| Layer | Choice |
|---|---|
| Frontend | React 19, Vite 8, TypeScript 5.9, React Router 7 |
| Styling | Tailwind CSS 4 |
| State | Zustand |
| Animation | Framer Motion |
| Backend / DB | Convex (queries, mutations, actions, crons) |
| Auth | Convex Auth — email/password + Google OAuth |
| Tests | Vitest, Testing Library, convex-test, fast-check |
| Deploy | Vercel (frontend) + Convex (backend) |

## Repository layout

```
src/
  pages/        route pages (lobby, games, shop, leaderboard, profile, legal)
  components/   UI, game boards, auth forms, admin tables
  stores/       Zustand stores (auth, game, UI)
  lib/          validators, formatters, constants, i18n
  test/         shared test setup
convex/
  schema.ts     database schema
  auth.ts       Convex Auth setup
  *.ts          game logic, coin economy, moderation, e-mail, crons
  *.test.ts     backend unit, integration and property tests
```

## Getting started

Requirements: Node.js 20+, npm, and a Convex account (the backend runs on Convex).

```bash
npm install

# 1. Configure the Convex client URLs
cp .env.example .env.development.local
# edit .env.development.local with YOUR deployment URLs

# 2. Start your own Convex dev deployment (creates it on first run)
npx convex dev

# 3. In a second terminal, start the frontend
npm run dev
```

The app starts on http://localhost:5173. Without valid Convex URLs the UI loads but cannot read or write data.

## Environment variables

Client-side (`.env.development.local`, never commit):

- `VITE_CONVEX_URL` — Convex deployment URL
- `VITE_CONVEX_SITE_URL` — Convex HTTP actions URL

Backend-side (set in the Convex dashboard or with `npx convex env set`):

- `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` — transactional e-mail
- `RAPIDAPI_KEY` (or `API_FOOTBALL_KEY`), `RAPIDAPI_FOOTBALL_HOST` — sports data
- `API_FOOTBALL_DAILY_CAP` — daily sports API request budget
- Google OAuth credentials if you enable Google sign-in

`.env.example` documents the full list. No real deployment URL or credential is committed to this repository.

## Tests

There are 46 test files: backend tests under `convex/` (unit, integration with `convex-test`, and property tests with `fast-check`) and component tests under `src/`.

```bash
npm test          # vitest --run
npm run test:ui   # watch / UI mode
npm run typecheck
npm run convex:typecheck
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | production build |
| `npm run preview` | preview the build |
| `npm run lint` | ESLint |
| `npm test` | run the test suite once |
| `npm run convex:deploy` | deploy backend functions to Convex |

## Notes

- Virtual coins only: this is an entertainment product and does not process real-money gambling.
- Deployment-specific values (Convex deployment, OAuth credentials, API keys) are intentionally absent; bring your own.
