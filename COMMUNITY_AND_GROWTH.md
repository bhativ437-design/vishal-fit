# Personall Fitness — Community, Accountability & Referral Growth

**Last Updated:** 2026-12-28  
**Scope:** Controlled beta growth & private accountability (no public social feeds, no unrestricted DMs, no weight-loss leaderboards).

---

## 1. Privacy-First Shareable Cards & Programmes
- **Workout Cards (`src/utils/shareCards.ts`):** Selectable non-sensitive fields rendered client-side via HTML5 Canvas (`whatsapp` 4:5, `ig_story` 9:16, `ig_post` 1:1). Body weight, waist circumference, and progress photos are **never included by default**. Requires explicit approval and supports instant revocation (`revokeSharedArtifact`).
- **Shareable Programmes:** Exports `ProgrammeImportSchema`-compatible JSON with personal weights stripped (`suggestedWeightKg: null`) and explicitly labelled `"User-shared template (Not professionally verified)"`.

## 2. Private Accountability, Challenges & Safety
- **Workout Buddies (`db.buddyConnections`):** Mutual consent required; `shareLocationAndSchedule` defaults to `false`; supports accept, decline, block, and safety reporting (`reportCommunityAbuse` -> moderation queue).
- **Private Consistency Challenges (`db.privateChallenges`):** Focuses on workout completion and check-in consistency—never competitive weight-loss leaderboards or unsafe volume.
- **Transparent Referrals (`db.referralEvents`):** Unique code (`PF-...`), attribution stages (`invited`, `accepted`, `account_created`, `first_workout_completed`), duplicate/self-referral prevention, and **zero financial rewards or unapproved future reward promises**.
