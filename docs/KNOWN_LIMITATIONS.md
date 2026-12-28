# Known Limitations & Commercial Launch Gap Assessment

## Technical & iOS PWA Limitations
1. **No Physical iPhone Hardware Test in CI:** E2E tests ran on Playwright Chromium and WebKit (`430×932`); physical iPhone 15 Pro Max Safari testing should be performed by the founder.
2. **iOS Background Execution:** Safari PWAs cannot run reliable background audio alarms when the device is locked or access Apple HealthKit / Watch directly. Timestamp-based timers recover accurately on reopen, and `.ics` calendar export provides native iOS alerts.
3. **Storage Eviction:** iOS Safari may clear IndexedDB if unused for extended periods; periodic JSON backup to Files/iCloud Drive is recommended.
4. **External Video Links:** Exercise form text and SVG diagrams work offline; YouTube demonstration links require internet access and remain subject to YouTube's availability and licensing.

## Commercial Launch Readiness Gaps (Stage C)
- Multi-user server authentication (passkeys/MFA) and server-side authorisation.
- Legal review of Privacy Policy, Terms of Use, and DPDP/GDPR compliance.
- Independent OWASP ASVS Level 2 security review and commercial asset/video licensing clearance.
- Qualified exercise-science / medical content review before public distribution.
