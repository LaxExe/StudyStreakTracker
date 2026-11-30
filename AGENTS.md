# StudyStreak Tracker — Agent & Engineering Guidelines

## 1. Project Overview
StudyStreak Tracker is a voice-first activity and study streak tracker modeled after GitHub's contribution wall and built with a minimalist, high-density engineering aesthetic.

- **Stack**: Next.js (App Router), React, TypeScript, Tailwind CSS v4, Lucide Icons, Firebase (Auth & Cloud Firestore).
- **Hosting**: Vercel (Production + Preview deployments per Pull Request).
- **Repository**: `https://github.com/LaxExe/StudyStreakTracker`

---

## 2. Core Design System Standards
All agents and contributors must follow [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md):

- **Canvas & Surfaces**: Off-white canvas (`#fafafa`), crisp white cards (`#ffffff`), subtle surface (`#f6f8fa`), sharp hairline borders (`1px solid #d8dee4` / `#ebebeb`).
- **GitHub + HireMe Blend**: Sharp `4px`/`6px` corners (`rounded-[4px]`, `rounded-[6px]`), `2px` contribution cells (`rounded-[2px]`), GitHub green primary CTAs (`#2da44e` / `#1f883d`), and monochrome neutral surfaces.
- **Typography**: Sans-serif primary UI stack; monospace strictly for dates, durations, points, streaks, counts, `@username`, and parsed voice metadata.
- **Tactility**: Interactive controls use `active:scale-95 transition-all duration-150`.
- **Anti-Patterns**:
  1. No tutorial hints or helper clutter (e.g., `(click to edit)`, `(expand)`).
  2. No saturated backdrops or heavy drop shadows; keep color strictly functional (categories, contribution intensity, status).
  3. Empty states must be quiet and single-line (`text-xs font-mono text-[#a8a8a8]`).

---

## 3. Architecture & File Structure
```text
StudyStreakTracker/
├── .github/
│   ├── pull_request_template.md   # Standard PR checklist
│   └── workflows/
│       └── ci.yml                 # Typecheck + build verification on PRs
├── src/
│   ├── app/
│   │   ├── api/ai/
│   │   │   ├── categorize/route.ts # Gemini LLM highlight auto-categorization
│   │   │   └── voice/route.ts      # Gemini multimodal audio transcription + categorization
│   │   ├── layout.tsx              # Root layout, AuthProvider, Navbar, Footer
│   │   ├── globals.css             # Tailwind v4 tokens, GitHub green ramp, animations
│   │   ├── page.tsx                # Landing page (redirects signed-in users to /dashboard)
│   │   ├── login/page.tsx          # Sign-in / Sign-up (Email/Password + Google)
│   │   ├── dashboard/page.tsx      # Streak banner, Daily Highlights card, monthly wall, day detail
│   │   └── trackers/page.tsx       # Custom activity tracker CRUD (name, description, color)
│   ├── components/
│   │   ├── Navbar.tsx              # Sticky header + mobile bottom dock
│   │   ├── Footer.tsx              # Hairline footer
│   │   ├── StreakBanner.tsx        # Duolingo-style streak motivation + 7-day checkmarks
│   │   ├── DailyHighlightsCard.tsx # 3–5 daily highlights card + LLM voice recorder
│   │   ├── MonthlyContributionWall.tsx # Monthly calendar wall (default) + Year toggle
│   │   └── DayDetailPanel.tsx      # Click-a-day list of all highlights for that date
│   ├── context/
│   │   └── AuthContext.tsx         # Firebase Auth state + local-storage fallback
│   ├── lib/
│   │   ├── firebase.ts             # Firebase client SDK initialization
│   │   ├── store.ts                # Cloud Firestore CRUD + local fallback
│   │   └── stats.ts                # Monthly/yearly grid builders and streak calculations
│   └── types/
│       └── tracker.ts              # Shared interfaces, color ramps, starter categories
├── firestore.rules                # Strict per-user Firestore Security Rules
├── firestore.indexes.json         # Composite indexes for Firestore queries
├── firebase.json                  # Firebase project service configuration
├── DESIGN_SYSTEM.md               # Visual & interaction specification
└── AGENTS.md                      # This engineering handbook
```

---

## 4. Firebase Auth & Cloud Firestore Conventions
- **Data Model**:
  - `users/{uid}` — user profile (`email`, `username`, `createdAt`, `updatedAt`)
  - `users/{uid}/categories/{categoryId}` — activity trackers (`name`, `slug`, `description`, `color`, `createdAt`)
  - `users/{uid}/logs/{logId}` — daily highlight logs (`categoryId`, `categoryName`, `text`, `date`, `source`, `createdAt`)
- **Security Rules**:
  - All documents are strictly owner-scoped (`request.auth != null && request.auth.uid == uid`) with `hasOnly`/`hasAll` schema validation and immutable `createdAt`.
  - Any schema change in `src/types/tracker.ts` or `src/lib/store.ts` **must** be mirrored in `firestore.rules` in the same PR.
- **Environment Variables**:
  - Required for AI voice & categorization: `GEMINI_API_KEY` (server-side only, never exposed to client).
  - Required for live Firebase mode: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.
  - Local fallback mode remains functional when env vars are unset so CI builds and local previews never break.

---

## 5. Git Workflow, Branching & Merge Protocol
All changes to StudyStreak Tracker follow a strict Pull Request workflow so `main` stays deployable at all times:

### 5.1 Branching Strategy
- Never push routine feature work or bug fixes directly to `main`.
- Branch off `main` using descriptive prefixes:
  - `feat/<short-name>` — new features (e.g. `feat/export-csv`, `feat/weekly-goals`)
  - `fix/<short-name>` — bug fixes (e.g. `fix/voice-duration-parsing`)
  - `chore/<short-name>` — tooling, docs, refactors, dependencies
  - `style/<short-name>` — UI / design system refinements

### 5.2 Commit Messages
Use Conventional Commits:
- `feat: add weekly goal indicator to contribution wall`
- `fix: parse "hour and a half" duration in voice logger`
- `chore: update firestore security rules for archived trackers`

### 5.3 Pre-PR Verification (Required)
Before opening or updating a Pull Request, run and verify:
```bash
npm run typecheck
npm run build
```
If `firestore.rules` changed, also validate with:
```bash
npx -y firebase-tools@latest deploy --only firestore:rules --dry-run
```

### 5.4 Pull Request & Merge Rules
1. Open a PR against `main` using `.github/pull_request_template.md`.
2. Wait for the **CI** GitHub Action (`typecheck` + `next build`) to pass.
3. Review the Vercel Preview deployment (when Git integration is connected) to verify UI/UX on both desktop and mobile viewports.
4. **Squash and merge** into `main` so commit history stays clean and linear, then delete the feature branch.
5. **Production Releases**: Merging into `main` triggers the production release (or deploy explicitly via `npx -y vercel deploy --prod` after merge). Never deploy unmerged experimental branches directly to production.
