# Personall Fitness — Content & Evidence Governance

**Last Updated:** 2026-12-28

---

## 1. Evidence & Heuristic Separation
- All core training claims in `src/utils/science.ts` and `EVIDENCE.md` include `id`, `authors`, `publicationDate`, `doi`/`url`, `evidenceType`, `populationStudied`, `relevantFindings`, `limitations`, `dateVerified`, and `reviewStatus`.
- UI controls (`ScienceView.tsx` "Why This?" cards) explicitly separate **peer-reviewed research** from **product implementation heuristics**.

## 2. Content Correction Moderation Workflow
- Users can submit reports via **Profile → Science → Report Content or Evidence Correction** for:
  - Incorrect exercise instructions
  - Incorrect muscle mapping
  - Broken video links
  - Unsupported claims
  - Outdated references
  - Incorrect calculations
- Reports are stored locally with `status: 'open'` in `db.founderFeedback` (`category: 'content'`) for manual verification. **Unverified corrections are never automatically published.**
