# Personall Fitness — Zero-Cost Free-Tier Assessment

**Verified Date:** 2026-12-28  
**Policy:** \$0.00 additional operating cost for Stage A (Founder Beta) and initial controlled beta.

---

## 1. Service-by-Service Assessment

| Service | Free-Tier Limits | Commercial Terms | Potential Overage / Billing Risk | Data Portability & Lock-In | Security Implications |
|---|---|---|---|---|---|
| **GitHub Pages** *(Active)* | Public repo static hosting; soft 100 GB/mo bandwidth | Permitted for static/OSS/personal sites | \$0 (no credit card required for static Pages) | 100% portable static Vite bundle | HTTPS enforced; CSP meta tag added in `index.html` |
| **Supabase (Free Plan)** *(Target Cloud)* | 50,000 MAU; 500 MB Postgres; 1 GB Storage; 5 GB egress; 2 projects; **pauses after 7 days inactivity** | Commercial use permitted on free tier | \$0 on free tier; Spend Cap enabled by default on paid plans | Standard PostgreSQL + JSON/CSV export (low lock-in) | Requires strict SQL RLS (`0001_phase1_rls.sql`); no service-role keys in frontend |
| **Firebase (Spark Plan)** *(Evaluated, Not Selected)* | 50,000 MAU; 1 GiB Firestore; 50K reads/20K writes/day; 10 GiB egress; **no Cloud Storage on Spark** | Commercial use permitted | Moving to Blaze requires credit card and carries runaway-bill risk | Proprietary NoSQL export | Firestore Security Rules |
| **Apple Sign-In** *(Evaluated, Excluded)* | Requires **\$99/year** Apple Developer Program | N/A | Violates \$0 policy | N/A | Excluded from UI until Stage C |
