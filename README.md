# THRIVE SPACE – Your Personal AI Wellness Companion

> **Breathe. Reflect. Thrive.**

THRIVE SPACE is a responsive, installable PWA (Progressive Web App) mental wellness and personal support platform built with React, TypeScript, Tailwind CSS, Framer Motion, Supabase (Auth, PostgreSQL, Row Level Security, Realtime), and Google Gemini AI.

## Features

- **12-Screen Experience**:
  - **Splash Screen**: Circular lotus meditation medallion with animated lavender-to-mint glow.
  - **Login & Signup**: Email/password login, show/hide password, remember me, password recovery, email verification, and Google OAuth.
  - **Home Dashboard**: Dynamic greeting, search & filters, Daily Calm banner, and 9 interactive wellness categories.
  - **9 Wellness Category Pages**: Mind Ease, Emotion Sharing, Loneliness Support, Career Confusion, Focus & Concentration, Self-Confidence, Relationship Problems, Anger Management, and Sleep & Relaxation.
  - **Interactive Wellness Tools**: Breathing timers (4-4-6, 4-7-8, bedtime), Pomodoro & focus timers, body scan, private journaling, emotion wheel, community circle, career self-discovery quiz & vision board, confidence goals, I-Feel communication builder, bedtime wind-down tracker, ambient Web Audio soundscapes, and articles.
  - **Thrive AI Chatbot**: Real-time streaming conversational AI powered by Google Gemini (`@google/genai`), with persistent chat sessions, suggested prompts, consent disclosure, and India/emergency crisis support resources.
  - **Explore & Profile**: Searchable wellness library, daily goal progress, journal history, saved activities, chat history, privacy settings, password change, and account deletion.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend / Serverless**: Vercel Serverless Functions (`api/chat.ts`) + Vite dev API middleware
- **Database & Auth**: Supabase Authentication, PostgreSQL, Row Level Security (RLS), Supabase Realtime
- **AI**: Google Gemini API (`@google/genai`)

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your values:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
   > **Security**: Never prefix `GEMINI_API_KEY` with `VITE_`. It is only read server-side in `api/chat.ts` and `vite.config.ts`.

3. **Run Supabase SQL migrations**:
   In your Supabase Dashboard → **SQL Editor**, run the contents of [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
   This creates all 7 tables (`profiles`, `chat_sessions`, `chat_messages`, `journal_entries`, `saved_activities`, `wellness_progress`, `user_preferences`), RLS policies, triggers, `delete_user_account()` RPC, and Realtime publications.

4. **Enable Google OAuth (Optional)**:
   In Supabase Dashboard → **Authentication → Providers → Google**, enable Google and add your Google Cloud OAuth Client ID & Secret, with redirect URLs pointing to your local/production domain (`/home` and `/auth`).

5. **Run the development server**:
   ```bash
   npm run dev
   ```

## Deploying to Vercel

1. Push this repository to GitHub (`.env` is gitignored).
2. Import the repository in **Vercel**.
3. In **Vercel Project Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` (Production, Preview, Development)
   - `VITE_SUPABASE_ANON_KEY` (Production, Preview, Development)
   - `GEMINI_API_KEY` (Production, Preview, Development — **Server-side secret**)
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite` (Optional)
4. Deploy! Vercel automatically builds the Vite frontend and serves `api/chat.ts` at `/api/chat`.
