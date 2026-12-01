# LeafLog

A voice-first daily highlight logger, monthly contribution heatmap, living botanical plant garden, and time-lapse study session archive. Speak or type 3–5 highlights a day, rate each effort from 1 to 10, watch your monthly grid shade by intensity, and keep every tracker's plant growing.

**Live app:** [leaflog-app.vercel.app/dashboard](https://leaflog-app.vercel.app/dashboard) | **Website:** [lakshman-codes.github.io](https://lakshman-codes.github.io) | **Author:** [Lakshman on GitHub](https://github.com/LaxExe)

---

## Table of Contents

- [Key Features](#key-features)
- [Complete System Architecture & How It Works](#complete-system-architecture--how-it-works)
  - [High-Level Architecture Diagram](#high-level-architecture-diagram)
  - [Pipeline 1: AI Voice Transcription & Multi-Highlight Extraction](#pipeline-1-ai-voice-transcription--multi-highlight-extraction)
  - [Pipeline 2: Effort Weighting & 10-Step Intensity Shading](#pipeline-2-effort-weighting--10-step-intensity-shading)
  - [Pipeline 3: Living Botanical Plant Garden & Growth State Machine](#pipeline-3-living-botanical-plant-garden--growth-state-machine)
  - [Pipeline 4: Time-Lapse Video Collections (Vercel Blob + IndexedDB)](#pipeline-4-time-lapse-video-collections-vercel-blob--indexeddb)
  - [Pipeline 5: Per-User Cloud Firestore Security & Local Fallback](#pipeline-5-per-user-cloud-firestore-security--local-fallback)
- [App Screens & Navigation](#app-screens--navigation)
- [API Reference](#api-reference)
- [Tech Stack](#tech-stack)
- [How to Build & Run](#how-to-build--run)
  - [Prerequisites](#prerequisites)
  - [1. Install Dependencies](#1-install-dependencies)
  - [2. Configure Environment Variables](#2-configure-environment-variables)
  - [3. Deploy Firestore Security Rules & Indexes](#3-deploy-firestore-security-rules--indexes)
  - [4. Run Locally & Build](#4-run-locally--build)
- [Repository Architecture](#repository-architecture)
- [About the Author](#about-the-author)

---

## Key Features

- **Voice-to-Log & AI Auto-Categorization**: Record spoken daily updates or type free-form highlights. Gemini (`gemini-flash-lite-latest`) transcribes audio, splits multi-activity updates into structured highlights, assigns an effort weight (`1–10`), and routes each entry into the best matching tracker category.
- **Monthly Contribution Wall**: GitHub-inspired monthly heatmap grid with smooth 10-step color interpolation per tracker accent, hover tooltips, day-detail inspection (`DayDetailPanel`), and streak counters (`StreakBanner`).
- **Living Botanical Plant Garden**: Every tracker category grows its own illustrated botanical species (`Fern`, `Agave`, `Sunflower`, `Lavender`, `Bamboo`, `Tulip`, `Lotus`, `Bonsai`) mapped to its accent palette. Consistent daily logging grows each plant; missing days causes it to shrink, and 7 consecutive missed days causes it to wither.
- **Effort Weighting (`1–10`)**: Interactive pie/weight control (`WeightPieControl`) lets you score each highlight's effort so high-intensity days stand out visually on the contribution grid.
- **Time-Lapse Session Collections**: Record study or work time-lapses directly in the browser (`TimeLapseRecorder`), upload up to 25 MB (`video/webm`, `video/mp4`, `video/x-matroska`) to Vercel Blob with automatic IndexedDB local persistence (`videoDb.ts`), and browse recorded sessions on a dedicated monthly hours grid (`CollectionDayViewer`).
- **Custom Trackers & Accent Palettes**: Start with `Study`, `Work`, `Fitness`, and `Personal`, or create custom categories with descriptions (used to guide the LLM router) and 8 curated color/plant themes.
- **Strict Per-User Security + Zero-Config Local Fallback**: Owner-only Cloud Firestore Security Rules (`firestore.rules`) with Firebase Authentication, plus seamless local fallback when Firebase environment variables are not configured.

---

## Complete System Architecture & How It Works

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Next.js 15 App Router (Frontend)                     │
│  / (Landing) · /dashboard · /trackers · /collections · /login           │
│  PlantGarden · MonthlyContributionWall · DailyHighlightsCard            │
│  TimeLapseRecorder · WeightPieControl · DayDetailPanel                  │
└──────────────────┬─────────────────────────────┬────────────────────────┘
                   │                             │
                   ▼                             ▼
┌─────────────────────────────────────┐ ┌─────────────────────────────────┐
│  Next.js API Routes (/api/*)        │ │  Client Persistence & Auth      │
│  - POST /api/ai/voice               │ │  - Firebase Auth (AuthContext)  │
│  - POST /api/ai/categorize          │ │  - Cloud Firestore (store.ts,   │
│  - POST /api/collections/upload     │ │    collectionsStore.ts)         │
│  - POST /api/collections/delete     │ │  - IndexedDB local video cache  │
└──────────────────┬──────────────────┘ │    (videoDb.ts)                 │
                   │                    └─────────────────────────────────┘
                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  External Managed Services                                              │
│  - Google Gemini API (@google/generative-ai · gemini-flash-lite-latest) │
│  - Vercel Blob (@vercel/blob · direct client video uploads up to 25 MB) │
│  - Firebase Cloud Firestore (strict owner-only firestore.rules)         │
└─────────────────────────────────────────────────────────────────────────┘
```

### Pipeline 1: AI Voice Transcription & Multi-Highlight Extraction

- **`POST /api/ai/voice`**: Accepts multipart audio blobs recorded in the browser along with the user's active category definitions (`id`, `name`, `description`). Sends the audio directly to `gemini-flash-lite-latest` to transcribe speech, split distinct accomplishments into individual highlights, infer an effort weight (`1–10`), and assign each highlight to its matching category.
- **`POST /api/ai/categorize`**: Accepts typed highlight strings and routes each one to the most relevant user category without inventing unknown categories.

### Pipeline 2: Effort Weighting & 10-Step Intensity Shading

Each logged highlight carries a `weight` from `1` to `10` (`src/types/tracker.ts`). Daily scores are mapped continuously through a two-stop RGB interpolator (`getColorForScore()`):
- `0` renders as neutral empty (`#ebedf0`)
- `1 → 5.5` interpolates from the category's `lightHex` tint to its primary accent `hex`
- `5.5 → 10` interpolates from `hex` to its deep `darkHex` shade, automatically switching foreground text contrast via `isDarkScore()`

### Pipeline 3: Living Botanical Plant Garden & Growth State Machine

Each of the 8 accent palettes in `ACCENT_PALETTE` maps to a distinct SVG plant species (`Fern`, `Agave`, `Sunflower`, `Lavender`, `Bamboo`, `Tulip`, `Lotus`, `Bonsai`) rendered by `PlantIllustration.tsx` inside `PlantGarden.tsx`. Growth state tracks consecutive logged days, missed-day shrinkage, and a 7-day wither threshold (`daysUntilDeath`), turning streak consistency into a visual garden.

### Pipeline 4: Time-Lapse Video Collections (Vercel Blob + IndexedDB)

The `/collections` workspace lets users record time-lapse sessions (`TimeLapseRecorder.tsx`) and track logged hours on a monthly grid (`buildCollectionMonthGrid()`):
- Video uploads use `@vercel/blob/client` signed client tokens from `/api/collections/upload` (capped at 25 MB for `video/webm`, `video/mp4`, and `video/x-matroska`) and are deleted cleanly via `/api/collections/delete-video`.
- Local IndexedDB storage (`src/lib/videoDb.ts`) provides fast playback and offline fallback when Vercel Blob is not configured.

### Pipeline 5: Per-User Cloud Firestore Security & Local Fallback

`firestore.rules` enforces strict owner-only access under `/users/{uid}` with field-level type, length, range (`weight` in `1..10`), date format (`YYYY-MM-DD`), and immutability (`createdAt`) validation across `categories`, `logs`, and `collections` subcollections. No public reads or writes are permitted.

---

## App Screens & Navigation

| Route | Purpose |
| --- | --- |
| `/` | Landing page introducing LeafLog, plant species preview, and contribution grid |
| `/dashboard` | Main workspace: voice/text daily highlight logger, streak banner, plant garden, monthly contribution wall, and day detail drawer |
| `/trackers` | Create, edit, and customize activity categories, LLM routing descriptions, and color/plant themes |
| `/collections` | Time-lapse study/work video recorder, session library, and monthly hours heatmap |
| `/login` | Email/password and Google authentication |

---

## API Reference

| Route | Method | Description |
| --- | --- | --- |
| `/api/ai/voice` | `POST` | Transcribe voice audio and extract categorized, weighted highlights via Gemini |
| `/api/ai/categorize` | `POST` | Route typed daily highlights to matching user categories via Gemini |
| `/api/collections/upload` | `POST` | Generate signed Vercel Blob upload tokens for time-lapse videos (up to 25 MB) |
| `/api/collections/delete-video` | `POST` | Delete a stored time-lapse video from Vercel Blob |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript 5.8 |
| Styling & Icons | Tailwind CSS v4, Lucide React |
| AI | Google Gemini (`@google/generative-ai`, `gemini-flash-lite-latest`) |
| Auth & Database | Firebase Authentication, Cloud Firestore (`firestore.rules`) |
| Media Storage | Vercel Blob (`@vercel/blob`) + browser IndexedDB (`videoDb.ts`) |
| Hosting | Vercel |

---

## How to Build & Run

### Prerequisites

- **Node.js** 20+
- A **Gemini API key** (for voice transcription and AI categorization)
- A **Firebase** project (Authentication + Cloud Firestore)
- Optional: **Vercel Blob** token (`BLOB_READ_WRITE_TOKEN`) for cloud time-lapse video storage

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
# Gemini LLM API Key (required for AI categorization and voice transcription)
GEMINI_API_KEY=

# Firebase Web App Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Optional: Vercel Blob token for cloud time-lapse video uploads
BLOB_READ_WRITE_TOKEN=
```

### 3. Deploy Firestore Security Rules & Indexes

```bash
npx -y firebase-tools@latest deploy --only firestore:rules,firestore:indexes
```

### 4. Run Locally & Build

```bash
# Development server
npm run dev

# Type check
npm run typecheck

# Production build & start
npm run build && npm start
```

Open [http://localhost:3000](http://localhost:3000).

---

## Repository Architecture

```
StudyStreakTracker/ (LeafLog)
├── firebase.json                 # Firebase configuration
├── firestore.rules               # Strict per-user Firestore Security Rules
├── firestore.indexes.json        # Firestore composite indexes
├── DESIGN_SYSTEM.md              # Visual design system tokens & standards
└── src/
    ├── app/
    │   ├── page.tsx              # Landing page
    │   ├── dashboard/            # Daily logger, plant garden & contribution wall
    │   ├── trackers/             # Category & plant theme manager
    │   ├── collections/          # Time-lapse video sessions & monthly hours grid
    │   ├── login/                # Firebase Auth sign-in / sign-up
    │   └── api/
    │       ├── ai/               # voice & categorize Gemini route handlers
    │       └── collections/      # Vercel Blob upload & delete handlers
    ├── components/
    │   ├── PlantGarden.tsx       # Botanical garden grid & growth status
    │   ├── PlantIllustration.tsx # 8 custom SVG plant species
    │   ├── MonthlyContributionWall.tsx
    │   ├── DailyHighlightsCard.tsx
    │   ├── DayDetailPanel.tsx
    │   ├── StreakBanner.tsx
    │   ├── WeightPieControl.tsx
    │   ├── TimeLapseRecorder.tsx
    │   └── CollectionDayViewer.tsx
    ├── context/AuthContext.tsx   # Firebase auth state provider
    ├── lib/                      # firebase, store, collectionsStore, stats, videoDb
    └── types/                    # tracker.ts, collection.ts
```

---

## About the Author

Built by Lakshman, a first-year Computer Engineering student at the University of Waterloo. See more of my work at [lakshman-codes.github.io](https://lakshman-codes.github.io).
