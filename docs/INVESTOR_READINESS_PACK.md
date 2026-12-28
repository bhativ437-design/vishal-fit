# Personall Fitness — Investor Readiness Pack

**Date:** 2026-12-28  
**Stage:** Stage A (Founder Personal Beta) + Stage B (Investor Showcase Ready)  
**Actual Traction Disclosure:** 1 founder beta user, 0 paid customers, \$0.00 revenue, \$0.00 operating expenditure. No TAM/SAM/SOM, revenue, or user counts are fabricated.

---

## 1. Product One-Pager
- **Positioning:** *Personall Fitness — workouts that adapt to your life.* An offline-first, evidence-informed personal training OS for independent commercial gym users.
- **Core Differentiators:**
  1. **Gym Navigator:** Reorders free equipment first and swaps blocked machines using confirmed gym inventory.
  2. **Explainable Progression:** Deterministic double-progression + RIR + conservative warm-up + plateau/deload intelligence backed by cited peer-reviewed sources (`ACSM 2009`, `Zourdos 2016`, `WHO 2020`).
  3. **Zero Lock-In & Local-First:** Works offline in IndexedDB (`VishalFitDB`), exports JSON/CSV/Fitness Passport/ICS, and integrates zero-cost ChatGPT consultation.

## 2. Competitive Pricing Benchmark (Verified 2026-12-28)
- **Global Trackers:** Hevy (~\$2.99/mo, \$23.99/yr), Strong (~\$4.99/mo, \$29.99/yr), Fitbod (~\$12.99–16/mo, \$80–90/yr), Alpha Progression (~\$12.99/mo, \$79.99/yr), Boostcamp (~\$14.99/mo, \$59.99/yr), Caliber (~\$12/mo Plus; \$200/mo Coach).
- **India Market:** HealthifyMe (₹2,499/yr AI; ₹3,400–6,500+/mo coaching), FITTR (₹6,000–20,000+/12 wks), cult.fit (₹12,000–25,000+/yr), Apple Fitness+ (₹149/mo, ₹999/yr India).
- **Unvalidated Tier Hypotheses (Inactive):** `Personall Free`, `Personall Pro`, `Personall Trainer`, `Personall Gym`, `Personall Corporate`. Payment collection is **not active**.

## 3. Commercial Roadmap & Risk Register
- **Roadmap:** Stage A (Founder Beta, active) -> Stage B (Controlled Invite Beta + Investor Showcase) -> Stage C (Multi-user cloud sync, native HealthKit/Health Connect, server-verified entitlements, legal/IP clearance).
- **Key Risks & Mitigations:**
  - *iOS Safari storage eviction* -> periodic JSON backup prompts + optional Stage C Supabase RLS sync.
  - *Supabase 7-day inactivity pause on Free Tier* -> upgrade to Supabase Pro (\$25/mo) only when controlled beta cohort requires SLA.
  - *Trademark/IP clearance* -> pre-launch trademark search required before commercial launch; no registration claimed.

## 4. Intellectual Property & Product Demo Guide
- **Original Assets:** `Personall` / `Personall Fitness` geometric logos (`public/logo-*.svg`), SVG exercise diagrams (`ExerciseDiagram.tsx`), front/back SVG muscle map (`MuscleMapSvg.tsx`), and application source code.
- **Demo Guide:** Open **Profile → Showcase Mode** for the 14-step isolated `DEMONSTRATION DATA` walkthrough, or visit `landing.html` / `#/site` for the public website and free tools.
