# SmartHR Studio

**SmartHR Studio** is a clean, macOS-inspired AI recruitment, employee performance, and career evaluation monorepo consisting of:

- **`apps/web`** — Public Web Portal (Landing & Desktop Downloads, Public Job Board `/jobs`, Direct Company Apply Links `/apply/:companySlug` and `/apply/:companySlug/:jobId`). Deployable free on Vercel.
- **`apps/desktop`** — Cross-Platform Electron Desktop App for Windows (`.exe`) & macOS (`.dmg`) with isolated **Company Portal** and **Individual Portal** workspaces.
- **`packages/shared`** — Shared TypeScript types, centralized CSS variable theme tokens (`macos-indigo` & `emerald-navy`), trilingual i18n (`EN` / `TR` / `AR` with automatic RTL/LTR), Supabase client, PDF text extraction (`pdfjs-dist`), and Gemini AI helpers.
- **`supabase/schema.sql`** — Complete PostgreSQL schema, Row Level Security (RLS) policies, and `cvs` Storage bucket setup.

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (Optional for Instant Demo Mode)
Copy `.env.example` to `.env` in the repository root and fill in your credentials:
```bash
cp .env.example .env
```

- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` — From your Supabase project settings.
- **Gemini API key:** do NOT put it in `.env` or any `VITE_` variable (those are bundled into the public app). Store `GEMINI_API_KEY` in Supabase Edge Function Secrets instead (see `supabase/functions/ai-gateway`).
- `VITE_WEB_APP_URL` — Your deployed Web Portal URL (e.g. `https://smarthr-studio.vercel.app`) used to generate Direct Apply Links in the Desktop App.
- `VITE_DOWNLOAD_WIN_URL` & `VITE_DOWNLOAD_MAC_URL` — GitHub Releases URLs for the `.exe` and `.dmg` download buttons.

> **Instant Demo Mode:** Even without `.env`, you can launch both apps immediately and click **Try Instant Demo (Company / Individual)** on the Desktop auth screen, or use **Load Demo Data** in Company Settings!

### 3. Initialize Supabase Backend
Run [`supabase/schema.sql`](./supabase/schema.sql) once in your Supabase SQL Editor. It creates all tables, helper functions, strict RLS policies, and the `cvs` storage bucket.

### 4. Run Locally
```bash
# Web Portal (http://localhost:5173)
npm run dev:web

# Desktop App (Electron + Vite renderer on http://localhost:5174)
npm run dev:desktop
```

---

## Automated Free Desktop Builds (Windows `.exe` & macOS `.dmg`)
Push a version tag to trigger `.github/workflows/release-desktop.yml`:
```bash
git tag v1.0.0
git push origin v1.0.0
```
GitHub Actions automatically builds unsigned installers on `windows-latest` and `macos-latest` and attaches them to the GitHub Release.
