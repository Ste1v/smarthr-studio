---
description: SmartHR Studio project guardrails — unified Web + Desktop parity, security headers, and deployment rules
---

# SmartHR Studio — Workspace Rules

## 1. Unified Web & Desktop Parity (Default)
- Apply every feature, UI change, bug fix, and security hardening to **both** the Web app (`apps/web`) and the Desktop Electron app (`apps/desktop`) together by default.
- Only scope a change to a single platform if the user explicitly asks to modify only Web or only Desktop.
- Always verify both workspaces before committing or deploying: `npm run typecheck && npm run build`.
- Remember that Supabase backend changes (RLS, RPCs, Edge Functions) take effect automatically for both platforms, while client-side changes (UI, Electron security/CSP, Vite configs) must be kept aligned across `apps/web` and `apps/desktop`.

## 2. Security & Deployment Guardrails
- **Netlify Redirect Precedence:** `apps/web/public/_redirects` overrides `[[redirects]]` in `netlify.toml`. Always keep dotfile/config `404!` block rules before the `/* /index.html 200` SPA fallback in both files.
- **Netlify Clean Deploy:** Never run `@netlify/mcp` directly from the workspace root (contains `node_modules` and large files that trigger HTTP 500). Deploy from a clean `git archive HEAD` snapshot in `/tmp` and remove the temp directory afterward.
- **Supabase `SECURITY DEFINER` RPCs:** Whenever creating or updating a `SECURITY DEFINER` function in `supabase/schema.sql` or migrations, explicitly run `REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC, anon;` before `GRANT EXECUTE ... TO authenticated;`.
