# Personall Fitness — Central Development Status

**Last Updated:** 2026-12-28T20:15:34+05:30 (Asia/Kolkata)  
**Active Stage:** Stage A — Founder Personal Beta (with isolated Stage B Showcase Mode & Stage C architecture/documentation)  
**Production URL:** `https://bhativ437-design.github.io/vishal-fit/`  
**Current Baseline Commit:** `8f2f4f62` (`feat: upgrade to Personall Fitness (Stage A/B/C)`)  
**Database:** `VishalFitDB` (IndexedDB via Dexie.js, Schema `v5`)  
**Operating Cost:** \$0.00 (100% local-first client storage + Workbox PWA + GitHub Pages static hosting)

---

## 1. Governance & Non-Negotiable Rules

All future phases follow the **Personall Fitness Master Product Development Rules**:

- **Phase-Gated Execution:** Execute only the explicitly requested phase; never proceed automatically to the next phase.
- **Zero-Cost Policy:** \$0 additional expenditure for founder beta and controlled testing. No paid APIs, cloud databases, auth providers, billing, or auto-renewing trials. Any external service introduced later must first have its free-tier limits, overage risks, terms, portability, and security documented.
- **Data & PWA Preservation:** Preserve `VishalFitDB` user records, workout history, programmes, preferences, measurements, and the existing GitHub Pages origin/manifest identity (`id`, `start_url`, `scope`). Always use versioned Dexie migrations with a documented rollback strategy.
- **Scientific & Metric Integrity:** Traceable citations (title, author/organisation, publication date, DOI/URL, findings, applicability, limitations, verification date, reviewer status) with clear separation between peer-reviewed evidence and implementation heuristics. No fabricated citations, metrics, or reviews.
- **Quality Targets (Not Certifications):** Targeting WCAG 2.2 AA accessibility, applicable OWASP security guidance, offline reliability, and explainable recommendations. No regulatory compliance or third-party security certification is claimed unless independently verified.
- **Commercial Controls:** Public user registration, payments, and paid subscriptions remain **inactive**.

---

## 2. Current Baseline Inventory (Verified at Commit `8f2f4f62`)

### Implemented & Verified (Automated Checks)
- **Branding & PWA Assets:** `Personall Fitness` / `Personall`, original SVG/PNG icons (`public/logo-dark.svg`, `public/logo-light.svg`, `public/favicon.svg`, `public/apple-touch-icon.png`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`), `BRAND_GUIDELINES.md`.
- **Database & Migrations:** Dexie `v1`–`v5` (`VishalFitDB`), preserving all user data across upgrades, plus JSON backup export/import with duplicate protection.
- **Core Fitness Engines:**
  - Mon–Fri revised split (`Pull`, `Legs`, `Push`, `Lower Body & Core`, `Upper Body`, `Sat/Sun Rest`) with Week 1 2-set overrides (`src/data/seedData.ts`, `src/utils/workoutModes.ts`).
  - Double-progression engine (`src/utils/progression.ts`), movement-pattern replacement engine (`src/utils/replacementEngine.ts`), live workout adaptation (`src/utils/adaptationEngine.ts`), Gym Navigator (`src/utils/gymNavigator.ts`), warm-up & plateau detection (`src/utils/plateauAndWarmup.ts`), and metrics/integrity checks (`src/utils/metrics.ts`).
  - Local Smart Coach + zero-cost ChatGPT clipboard/JSON handoff (`src/utils/coachEngine.ts`, `src/utils/chatgptWorkflow.ts`).
- **UI & Documentation:**
  - 5-tab mobile-first navigation (`Home`, `Workout`, `Coach`, `Progress`, `Profile`), interactive front/back SVG muscle map (`src/components/common/MuscleMapSvg.tsx`), Personall Science view (`src/components/science/ScienceView.tsx`), isolated Stage B Showcase Mode (`src/components/showcase/ShowcaseModeModal.tsx`), and Beta/Passport view (`src/components/feedback/BetaAndPassportView.tsx`).
  - Documentation: `README.md`, `BRAND_GUIDELINES.md`, `EVIDENCE.md`, `docs/PRODUCT_OVERVIEW.md`, `docs/SECURITY_AND_PRIVACY.md`, `docs/METRIC_DEFINITIONS.md`, `docs/KNOWN_LIMITATIONS.md`.

### Latest Verification Snapshot
- `npm run lint`: Passed (`0` errors, `0` warnings).
- `npm test`: `19/19` unit tests passed (`src/utils/fitness.test.ts`).
- `npm run build`: `tsc --noEmit && vite build` passed (`PWA v2.0.0`, `dist/sw.js` & `dist/manifest.webmanifest` generated).
- `npm run test:e2e`: Chromium (`430×932`) `1/1` passed; WebKit (`430×932`) `1/1` passed.
- Live Deployment: GitHub Actions run `52287825994` (`success`); `HTTP/2 200` verified on `/vishal-fit/`, `/vishal-fit/manifest.webmanifest`, and `/vishal-fit/sw.js`.

---

## 3. Known Limitations & Pending Future Phases

- **Physical Hardware:** Automated tests ran in Playwright Chromium and WebKit (`430×932`); physical iPhone 15 Pro Max Safari standalone testing is performed by the founder.
- **Third-Party Audits:** No formal external WCAG 2.2 AA, OWASP, or trademark/IP legal clearance has been conducted.
- **Inactive Commercial Features:** Multi-user cloud sync, public registration, and payments/subscriptions are intentionally disabled under the \$0 founder beta policy.

---

## 4. Phase Log

| Phase | Name | Status | Commit | Notes |
| --- | --- | --- | --- | --- |
| Baseline | Personall Fitness Stage A/B/C Upgrade | Complete | `8f2f4f62` | Deployed to GitHub Pages; all 19 unit tests + 2 E2E suites green. |
| Governance | Master Product Development Rules & `DEVELOPMENT_STATUS.md` | Complete | `a93c57d6` | Rules acknowledged and central status file created. |
| Phase 0 | Product Audit & Competitive Intelligence | Complete | `3f527ae3` | 30-area audit, 21-competitor matrix, pain points, positioning, backlog, and roadmap. |
| Phase 1 | Secure Authentication & Multi-User Foundation | Complete | `3f527ae3` | Dexie v6, Auth UI (10 screens), Founder Migration, Roles, Supabase RLS SQL, Sync Outbox, CSP, Draft Privacy/Terms. |
| Phase 2 | Personalised Onboarding & User Intelligence | Complete | `7be17326` | 6-stage/19-item progressive onboarding, 9 goals, 4 experience levels, 6 environments, deterministic programme recommender, safety/medical guidance, isolated user programmes. |
| Phase 3 | Premium Product Design & Experience | Complete | `044d49b2` | Lazy code-splitting (-64% initial JS), skeleton loaders, reduced-motion/fontScale/skip-link a11y, 5-viewport E2E (Chromium & WebKit 7/7), 10 verified screenshots. |
| Phase 4 | Adaptive Training Intelligence | Complete | `395ad9cb` | Enhanced replacement (experience/recovery/time), Gym Navigator revised duration, crowd sample-size uncertainty + real arrivalTime, inverse assistance/warmup PR fix, deload recommender, custom duration modes, `ADAPTIVE_ENGINE.md`. |
| Phase 5 | Personall Coach & Evidence Intelligence | Complete | `a92fa208` | 10 local coach intents, Personall Fitness Passport (Text/JSON, sensitive fields excluded by default), Why-This research vs. heuristic cards, Content Correction moderation queue, `COACH_ENGINE.md`, `CONTENT_GOVERNANCE.md`, `EXERCISE_MEDIA_LICENSES.md`. |
| Phase 6 | Nutrition, Recovery & Device Ecosystem | Complete | `38fd0237` | IFCT 2017 / USDA Indian food reference library (raw vs prepared), flexible meal guide, manual Apple Health XML/CSV importer, `DEVICE_ECOSYSTEM.md`. |
| Phase 7 | Community, Accountability & Referral Growth | Complete | `7d5f09ff` | Dexie v7, privacy-first PNG/Text share cards, sanitized shareable programmes, private buddies/blocking/reporting, consistency challenges, transparent referrals, `COMMUNITY_AND_GROWTH.md`. |
| Phase 8 | Public Website & Organic Acquisition | Complete | `365ecc98` | Static SEO `landing.html`, `robots.txt`, `sitemap.xml`, real screenshots, `PublicSiteView` (`#/site`, `#/tools`, `#/learn`, `#/waitlist`), 8 source-verified articles, UTM/referral waitlist, `SEO_DOCUMENTATION.md`, `ORGANIC_ACQUISITION_ROADMAP.md`. |
| Phase 9 | Product Analytics & Retention Intelligence | Complete | `a08ad56c` | Zod-validated privacy-filtered `analyticsSchema`, `trackSafeEvent`, 7-day activation & health summary, `FounderAnalyticsView`, 5 analytics/experiment docs. |
| Phase 10 | Business Architecture & Investor Readiness | Complete | `b2b031a1` | Feature entitlements, least-privilege `AdminAndBusinessModal` with audit log, WTP survey, live Founder Case Study, `INVESTOR_READINESS_PACK.md`, `INFRASTRUCTURE_COST_MODEL.md`. |
| Phase 11 | Security Hardening & Controlled Beta Launch | Complete (Awaiting Approval) | Pending push | `npm audit` (0 vulns), static security scan clean, DPDP 2025–2027 timeline verified, offline & backup/restore tests (38/38 unit + 9/9 Chromium & WebKit E2E), `CONTROLLED_BETA_RELEASE_REPORT.md`, `BETA_WELCOME_AND_SUPPORT.md`. Public registration remains locked (`founder_only`). |
