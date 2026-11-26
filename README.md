# 🎅 Secret Santa Web App

A mobile-first, festive Secret Santa web app for teams. Built with Next.js 15, React 19, TypeScript, Tailwind CSS, and Supabase.

## Features

- 🎄 Organizers create events, add names, and share WhatsApp links
- 🎁 Team members pick their own names from floating bubbles
- 🔒 Assignments are **always private** — not even the organizer sees who gifts whom
- 📸 Shareable gift card with download & Web Share API
- 🎲 Cryptographically secure draw algorithm (no Math.random)
- ❄️ Festive animated background with falling Christmas emojis

---

## Quick Start

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. In the **SQL Editor**, run the contents of [`schema.sql`](./schema.sql)
3. Copy your **Project URL** and **service role key** from Project Settings → API

### 2. Set Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
CRON_SECRET=generate-a-long-random-string
```

> ⚠️ **Never** prefix these with `NEXT_PUBLIC_`. The browser must never access Supabase directly.

### 3. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Deploy to Vercel

1. Push to GitHub
2. Import the repo in [Vercel](https://vercel.com)
3. Add the same environment variables in Vercel project settings
4. Deploy! The `vercel.json` configures a daily cron at `/api/cron/cleanup`

---

## Project Structure

```
secret-santa/
├── app/
│   ├── layout.tsx              # Root layout with festive background
│   ├── globals.css             # Global styles & animations
│   ├── page.tsx                # Home page (organizer / teammate tabs)
│   ├── organizer/
│   │   ├── new/page.tsx        # Create event form
│   │   └── [id]/page.tsx       # Organizer dashboard
│   ├── join/
│   │   └── [id]/page.tsx       # Team member flow
│   └── api/
│       ├── events/
│       │   ├── route.ts        # POST /api/events
│       │   └── [id]/
│       │       ├── route.ts    # GET /api/events/[id]
│       │       ├── claim/      # POST /api/events/[id]/claim
│       │       ├── me/         # GET  /api/events/[id]/me
│       │       ├── manage/     # GET  /api/events/[id]/manage
│       │       └── draw/       # POST /api/events/[id]/draw
│       └── cron/
│           └── cleanup/        # GET /api/cron/cleanup (daily)
├── components/
│   ├── GiftCard.tsx            # Canvas-based shareable card
│   └── EmojiBurst.tsx          # Confetti burst animation
├── lib/
│   ├── supabase.ts             # Supabase client (server-only)
│   ├── draw.ts                 # Draw algorithm (crypto.getRandomValues)
│   ├── crypto.ts               # ID/token generation
│   └── rateLimit.ts            # Simple in-memory rate limiter
├── scripts/
│   └── test-draw.js            # Draw algorithm test suite
├── schema.sql                  # Supabase DB schema
├── vercel.json                 # Vercel cron config
└── .env.example                # Environment variable template
```

---

## Running Tests

```bash
npm run test:draw
```

Runs 10,000+ draws with and without pinned pairs and validates:
- Each person gives exactly once
- Each person receives exactly once  
- Nobody gives to themselves
- Pinned pairs are always honored
- Distribution is statistically uniform

---

## Security Model

| Concern | How it's handled |
|---------|-----------------|
| Service role key | Server-only, never in browser or `NEXT_PUBLIC_` vars |
| Assignments | Never sent to any client except the giver's own receiver |
| Organizer view | Only sees pick/reveal status, never who-gifts-whom |
| Tokens | 32-byte crypto-random, never logged |
| RLS | Enabled on all tables; no policies = service role only |
| Rate limiting | Claim and reveal endpoints limited per IP |

---

## Database Schema

See [`schema.sql`](./schema.sql). Three tables:

- **events** — event config, organizer token, draw status
- **claims** — who claimed which name + member token
- **assignments** — the draw result (giver → receiver), after draw runs

RLS is enabled with no policies, so only the service role key (server-side) can access data.

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server-only!) |
| `CRON_SECRET` | Random secret for authorizing the cleanup cron |
