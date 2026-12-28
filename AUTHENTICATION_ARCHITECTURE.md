# Personall Fitness — Phase 1 Authentication Architecture

**Date:** 2026-12-28  
**Status:** Phase 1 Implemented (Controlled Registration: `founder_only` default; Public Registration: **Locked**)

---

## 1. Backend & Provider Selection Rationale

| Criterion | Supabase (Selected Cloud Target) | Firebase (Spark Free Tier) | Local-First IndexedDB (Always-On Core) |
|---|---|---|---|
| **Auth Capability** | 50,000 MAU; Email/Password, OAuth | 50,000 MAU; Email/Password, OAuth | Offline Guest Mode + local SHA-256 salted verification |
| **Database Model** | PostgreSQL (relational; maps 1:1 to Dexie tables) | Firestore (NoSQL) | IndexedDB via Dexie.js (`VishalFitDB` v6) |
| **Row-Level Security** | Native SQL RLS (`auth.uid() = user_id`) | Firestore Security Rules | Client ownership guard (`assertRecordOwnership`) |
| **Storage (Media)** | 1 GB included on Free Tier | **Not included on Spark** (requires Blaze card) | Device IndexedDB (photos kept local-only by default) |
| **Billing / Overage Risk** | Spend Cap enabled by default on paid plans; free tier hard-bounded | Blaze plan has historical runaway-bill risk | \$0.00 |
| **Inactivity Behaviour** | Auto-pauses after 7 days of zero requests (data preserved) | Never pauses | Always available offline |

**Decision:** Keep **IndexedDB (`VishalFitDB`) as the primary offline-first store** and target **Supabase Free Tier** for optional multi-device sync when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured.

---

## 2. Authentication Methods & Zero-Cost Compliance

- **Email-Based Authentication:** Supported via `src/utils/authEngine.ts` and `src/components/auth/AuthModal.tsx` (10 screens: Welcome, Create Account, Login, Forgot Password, Reset Password, Email Verification, Logout, Session Expired, Account Settings, Account Deletion).
- **Offline Guest Mode:** Enabled by default so existing and offline gym users never lose access without internet.
- **Google Sign-In:** Architecturally supported via Supabase OAuth when `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_GOOGLE_AUTH_ENABLED=true` are configured; **hidden in UI unless configured**.
- **Apple Sign-In:** Evaluated and **disabled** (`isAppleSignInConfigured() === false`) because web/PWA Sign in with Apple requires a **\$99/year Apple Developer Program** membership, violating the \$0 policy.

---

## 3. Roles & Controlled Registration

- **Roles (`src/types/auth.ts` & `supabase/migrations/0001_phase1_rls.sql`):**
  `guest`, `registered_user`, `founder`, `administrator`, `future_trainer`, `future_gym_manager`.
  Trainer and gym-manager functionality remain **inactive**.
- **Controlled Registration Modes:** `disabled`, `founder_only` (default), `invite_only`, `closed_beta`, `public` (locked in UI).
- **Security Controls:** Zod schema validation (`src/schemas/authSchema.ts`), 5-attempt / 15-minute lockout rate limiting, account-enumeration-safe generic messages, and CSP `<meta>` header in `index.html`.
