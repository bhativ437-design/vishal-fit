# Personall Fitness — Database Security & Row-Level Security (RLS)

**Date:** 2026-12-28  
**Migration File:** `supabase/migrations/0001_phase1_rls.sql`  
**Local Schema:** `VishalFitDB` `version(6)` (`src/db/database.ts`)

---

## 1. Ownership Boundaries & Default-Deny RLS

Every user-owned domain in `supabase/migrations/0001_phase1_rls.sql` has `ENABLE ROW LEVEL SECURITY` and strict `auth.uid() = user_id` policies for `SELECT`, `INSERT`, `UPDATE`, and `DELETE`:

- `user_profiles`
- `account_settings`
- `workouts`
- `programmes`
- `measurements`
- `exercise_preferences`
- `equipment_profiles`
- `habits`
- `recovery_records`
- `reports`
- `coach_history`
- `private_media`

## 2. Trusted Role Enforcement

- `public.user_roles` allows `SELECT` only for `auth.uid() = user_id` and provides **no** `INSERT`/`UPDATE`/`DELETE` policies for authenticated clients—preventing privilege escalation from the frontend.
- Client-side repository guard `assertRecordOwnership(recordUserId, currentUserId, role)` in `src/utils/syncEngine.ts` enforces the same boundary locally during offline/multi-account testing.

## 3. Secret Management

- Zero backend secrets, service-role keys, or founder credentials are embedded in frontend source code or committed to git.
- Only public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (safe when RLS is enabled) are referenced via `import.meta.env`.
