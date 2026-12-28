# VISHAL FIT — Personal Fitness & Transformation PWA

A local-first, offline-capable Progressive Web App built specifically for **Vishal Bhati** (Hype The Gym, Sector 45, Gurugram, India), optimised for **iPhone 15 Pro Max** in Safari standalone mode.

## Key Features

- **5-Tab One-Handed Interface:** `Home`, `Workout`, `Progress`, `Habits`, `Profile`.
- **Preloaded 4-Week Programme (`Month 01 — Foundation & Transformation`):** Dynamic `Asia/Kolkata` scheduling (Mon–Fri training, Sat–Sun rest), Week 1 2-set overrides (preserving calf raises and timed carries), and editable start date.
- **Workout Session Experience:** Instant set persistence in IndexedDB, automatic restoration of unfinished sessions after app closure, +/- quick weight & rep controls, RIR & form-confidence selectors, exercise reordering, equipment-safe substitutions, and timestamp-based rest timers accurate across backgrounding.
- **Rule-Based Double Progression:** Recommends smallest available weight increases only after hitting top reps with >= 2 RIR and solid form, never auto-increasing without confirmation and never rewarding training through pain.
- **Cardio Coach:** Separate Treadmill & Cycling interfaces with guided phases, visual incline profile, and weekly post-workout cardio targets (115 → 125 → 135 → 150 min).
- **4 Flexible Modes:** Full (60–75m), Compact (45–60m), Express (~30m), Minimum (~20m) without mutating the underlying template.
- **Habits, 30s Check-In & Missed-Workout Recovery:** Simple daily checklist (no calorie counting), readiness check-in with medical-stop safety warning, and non-judgmental barrier tracking.
- **Progress Analytics & 4-Week Report:** Recharts visualizations (weight + 7-day rolling average, waist, strength, volume, cardio, habits), local compressed progress photos, PRs, and printable/PDF 4-week report.
- **Backup, Export & Programme Portability:** Full JSON backup/restore (with duplicate detection), CSV exports, `.ics` Apple Calendar reminder export, and validated JSON programme import.

## Documentation

- [Scientific Evidence & Validation](EVIDENCE.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE.md)
- [Sample Programme JSON](docs/programme.sample.json)

## Local Development & Testing

```bash
npm install
npm run dev          # Local dev server
npm test             # Vitest unit & integration tests
npm run test:e2e     # Playwright mobile viewport E2E tests
npm run build        # TypeScript strict check + Vite PWA production build
```

## Installing on iPhone 15 Pro Max (Safari)

1. Open the live HTTPS URL in **Safari** on your iPhone.
2. Tap the **Share** button in Safari's bottom bar.
3. Tap **Add to Home Screen** → **Add**.
4. Launch **VISHAL FIT** from your Home Screen for standalone full-screen mode and offline logging.

> **Important iOS Storage Notice:** iOS Safari may clear website storage if an installed web app is unused for an extended period or if device storage is critically low. Use **Profile → Backup → Export Full JSON Backup** periodically to keep a safe copy in iCloud Drive or Files.
