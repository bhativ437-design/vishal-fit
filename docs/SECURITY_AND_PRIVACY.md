# Security, Threat Model & Privacy Readiness — Personall Fitness

> **Disclaimer:** Automated checks and local controls do not constitute an independent security audit or legal compliance certification. Draft legal policies require qualified legal counsel review before commercial launch.

## 1. Threat Model & Controls (Local-First Architecture)
- **Malicious JSON Imports / XSS:** All programme and ChatGPT modification imports are validated via strict Zod schemas (`ProgrammeImportSchema`, `WorkoutModificationSchema`), unknown exercise IDs are rejected, strings are stripped of HTML tags and `javascript:` URLs (`sanitizeImportedText`), and no imported code is ever executed.
- **No Secrets in Frontend:** Zero API keys, credentials, or third-party tracking scripts exist in the repository or bundle.
- **Content Security Policy (CSP):** `index.html` enforces `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, and `connect-src 'self' https://*.supabase.co`.
- **Phase 1 Auth & Multi-User Isolation:** Client-side 5-attempt / 15-minute lockout rate limiting, account-enumeration-safe generic responses, strict Zod input validation (`src/schemas/authSchema.ts`), `assertRecordOwnership()` client guard, and PostgreSQL Row-Level Security (`supabase/migrations/0001_phase1_rls.sql`) enforcing `auth.uid() = user_id` on all 12 user-owned tables.
- **Draft Privacy & Consent Controls:** `PrivacyAndLegalModal` presents draft Privacy Policy and Terms of Use (`v0.1-draft`, marked for professional legal review), local-vs-cloud storage explanation, account export, and account deletion. Progress photos remain local-only by default.
- **Data Isolation:** Investor Showcase Mode uses static, isolated `DEMONSTRATION DATA` and never reads or writes `VishalFitDB`.
- **Browser Storage Limitation:** IndexedDB is unencrypted at rest on the device and may be evicted by iOS Safari under storage pressure or prolonged inactivity. Users are prompted to export periodic JSON backups.

## 2. Regulatory Applicability Matrix (Pre-Commercial)
| Jurisdiction | Framework | Status / Notes |
|---|---|---|
| India | Digital Personal Data Protection Act, 2023 & Rules 2025 | Phased commencement: Nov 13, 2025 (DPBI/definitions), Nov 13, 2026 (Consent Managers), May 13, 2027 (full Data Fiduciary obligations, Rule 3 notices, Rules 5–16 safeguards/breach reporting). Requires qualified legal review before commercial launch. |
| EU / UK | GDPR (Special Category Health Data) | Requires explicit consent, data portability (JSON/CSV already supported), and erasure controls prior to EU launch. |
| US | State privacy & FTC Health Breach Notification | Requires clear non-medical fitness positioning and breach response plan before US commercial launch. |
