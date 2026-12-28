# Personall Fitness — Apple & Android Device Ecosystem

**Last Updated:** 2026-12-28

---

## 1. Documented Free PWA Capabilities (Available Today)
- **Calendar Exports (`.ics`):** Supported (`generateGymScheduleIcs` in `src/utils/backup.ts`) for Apple Calendar & Google Calendar reminders.
- **Share Sheet (`navigator.share`):** Supported on iOS Safari & Android Chrome (`shareTextViaNativeSheet` in `src/utils/healthImport.ts`), with clipboard fallback.
- **Camera / Photo Picker:** Supported via `<input type="file" accept="image/*" />` for local-only compressed progress photos.
- **Clipboard & Files:** Supported for JSON/CSV backups, Fitness Passport exports, and ChatGPT prompt handoff.
- **Screen Wake Lock:** Supported during active workouts (`navigator.wakeLock?.request('screen')`).
- **Keyboard Dictation:** Native iOS/Android keyboard microphone dictation works in all `<input>` / `<textarea>` fields.
- **Manual Health Export Import:** `importManualHealthData()` in `src/utils/healthImport.ts` parses Apple Health `export.xml` (`HKQuantityTypeIdentifierBodyMass`, `HKQuantityTypeIdentifierStepCount`) or CSV locally.

---

## 2. Platform Limitations & Future Native Requirements (Stage C)
- **Ordinary PWAs cannot directly read/write Apple HealthKit, Apple Watch sensors, or Android Health Connect.** We do not claim direct native wearable sync in the current PWA.
- **Future Stage C Native Requirements:**
  - **iOS / Apple Watch:** Requires native Swift/Capacitor HealthKit entitlement + **\$99/year Apple Developer Program** membership.
  - **Android:** Requires Google Play Console (\$25 one-time) + Android Health Connect SDK permissions.

---

## 3. Feasibility of Optional Future Features (Under \$0 Policy)
- **Food Photo Recognition & Barcode Scanning:** Commercial nutrition/vision APIs incur recurring usage fees; deferred to Stage C or optional user-supplied external tools.
- **Automated Step & Sleep Sync:** Requires native HealthKit / Health Connect bridges (Stage C).
