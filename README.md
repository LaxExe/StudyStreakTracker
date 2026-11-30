# StudyStreak Tracker

Developer-grade voice activity logger with a GitHub-style 52-week contribution wall, activity-specific tracker filters, Firebase Authentication, and Cloud Firestore.

## Features

- **Voice-to-Log & Auto-Categorization**: Click **Speak** and say *"I did three hours of linear algebra"* or *"I went to the gym for two hours today"*. StudyStreak extracts duration, date, and title, then automatically routes the entry into your matching tracker category.
- **GitHub-Style Contribution Wall**: 52-week heatmap grid with sharp corners, hairline borders, intensity legend, hover tooltips, day-click filtering, and streak counters.
- **Activity-Specific Tracker Filters**: Filter the contribution wall, stats strip, and contribution activity timeline by **All** or any custom tracker (`Study`, `Work`, `Fitness`, `Personal`, or trackers you create with custom voice keywords and colors).
- **Firebase Auth & Cloud Firestore**: Email/password and Google Sign-In backed by per-user Firestore Security Rules (`firestore.rules`), with seamless local fallback when Firebase environment variables are not configured.

## Stack

- **Framework**: Next.js (App Router), React, TypeScript
- **Styling**: Tailwind CSS v4 (HireMe Minimalist Engineering Design System + GitHub sharp-outline green aesthetic)
- **Icons**: Lucide React
- **Auth & Database**: Firebase Authentication + Cloud Firestore
- **Hosting**: Vercel

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your Firebase Web App config:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

## Development

```bash
npm install
npm run dev
```

## Firestore Rules

Deploy security rules with:

```bash
npx -y firebase-tools@latest deploy --only firestore:rules
```
