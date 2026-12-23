# Titan Foresight

- **Production:** [titan-foresight.vercel.app](https://titan-foresight.vercel.app) (the `main` branch)
- **Review:** [titan-foresight-embed.vercel.app](https://titan-foresight-embed.vercel.app) (the `embed` branch, checked before it goes to production)

Foresight (powered by Titan) — Mastercard detection-queue triage, built from the **Titan** section of the
[Titan Foresight (Mastercard) Figma prototype](https://www.figma.com/design/xGMGiOYpYYiehaXZIIHtwn/Titan-Foresight--Mastercard-?node-id=3096-84014).

Next.js 15 (App Router) · Tailwind CSS v4 · [shadcn/ui](https://ui.shadcn.com) · Recharts.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Password

One shared password protects the site. The server reads it from the `SITE_PASSWORD` environment variable.

1. In Vercel, open the project's Settings, then Environment Variables.
2. Add `SITE_PASSWORD` for Production and Preview. The production and review sites each need it.
3. Redeploy. A deployment does not read a variable that you add after it starts.

- A login lasts 30 days. Log Out in the account menu ends it in that browser. A new password ends every login after the redeploy.
- A deployed site with no `SITE_PASSWORD` stays locked, and Login says that the password is not set.
- `npm run dev` asks for no password. To test Login on your computer, add `SITE_PASSWORD=<password>` to `.env.local`.

## Screens

| Route | Figma flow |
| --- | --- |
| `/login` | Not in Figma. The shared password, which opens every other page |
| `/queues` | Queue View — Detection Queues list |
| `/queues/[queueId]` | Detection Queue — summary bar, alerted-merchant grid, Mark Work & Disposition popover, View picker, Edit / Create View sheet |
| `/merchants` | Merchant View — Alerted Merchants grid with per-merchant queues popover and pagination |
| `/merchants/[mid]` | Merchant Details — alert status, MC Score chart/grid, transaction history, cases, merchant notes |
| DQ Details dialog | Opened from any "DQ Details" link — parameter results, today's cycles, alert history |

## Structure

- `src/components/ui/*` — shadcn components (generated; theme tokens in `src/app/globals.css`)
- `src/components/titan/*` — app components (sidebar, alert grid, disposition control, view sheet, DQ dialog…)
- `src/lib/data.ts` — mock data for Report Date 10/28/2026
- `src/lib/store.tsx` — client state (work status, saved views, notes, cases) — in-memory, resets on reload
