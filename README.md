# 怀念博物馆 · Memory Museum

A private, pixel-art museum you open for someone you miss — walk through its rooms
and display their objects, their catchphrases, their voice, the letters you never
sent. Invite family and friends to curate it with you; hold a quiet closing
ceremony when you're ready to let it rest. Warm, unhurried, never pushy.

> The full product spec lives in **[`docs/MVP.md`](docs/MVP.md)** — it is the
> source of truth for scope, data model, RLS, and acceptance.

## Stack

Vite · React · TypeScript · **Phaser 3** (pixel scenes) · easystar.js (A* click-to-move)
· Supabase (Postgres + Auth + Storage + RLS) · TanStack Query · Zod · i18next (en / zh-CN).

## Run it

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL + anon key (optional for scene preview)
npm run dev
```

Without a `.env.local`, the app still runs as a **scene preview**: walk the
entrance → main hall → the four sub-halls with keyboard (WASD / arrows) or
tap-to-move. Auth and data features switch on once Supabase is configured.

Apply the database schema from **[`supabase/schema.sql`](supabase/schema.sql)**
in the Supabase SQL editor, and create two **private** Storage buckets
(`exhibit-images`, `exhibit-audio`).

## Where things are

```
docs/MVP.md            full spec (source of truth)
supabase/schema.sql    tables + Row Level Security + helper RPCs
src/game/              Phaser layer — scenes, config, event bus (no DB access)
src/ui/                React overlays (forms, top bar, list-view fallback)
src/lib/               supabase client, query client
src/i18n, src/locales  en / zh-CN strings (no hard-coded UI text)
```

The game layer never touches the database. It emits intents on `gameBus`
(`src/game/bus.ts`); React listens and opens the matching overlay.

## Status

- **Scaffold + scenes** (§11.2–3): entrance → main hall → 4 zones, movement +
  collision + A* pathfinding, time-of-day lighting, language switch, list-view fallback.
- **Attic · Objects & Stories loop** (§11.5): add / view / edit / delete object
  exhibits with image compression, era / place / category / tag fields, wall-slot
  mapping (12 cases + archive cabinet with tag filter). Runs **local-first** behind
  a `Repo` interface (`src/data/`) — swap in the Supabase adapter when auth lands.

Next milestones follow `docs/MVP.md` §11 (auth + 开馆, then the other three zones).
