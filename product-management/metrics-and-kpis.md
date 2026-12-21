# Product Metrics & KPIs

## North Star Metric
**Weekly Tailored CVs Exported (WTCE)**  
*Why:* A user who pastes a job ad, tailors their CV, and exports a PDF has experienced the complete end-to-end value of TailorCV.

---

## AARRR Funnel Metrics

| Stage | Metric | Target (v1.1 Beta) | How Measured |
| --- | --- | --- | --- |
| **Acquisition** | New Signups / Week (Email vs. Google OAuth split) | > 50% via Google Sign-In | `POST /api/auth/register` & `/google` events |
| **Activation** | % of new users who populate a CV (via Import, Sample, or Manual) AND run their first Job Tailor within 24h | ≥ 60% | `cv.lastTailoredAt` set within 24h of `user.createdAt` |
| **Engagement** | Average Job Tailors per active user per week | ≥ 3 / week | Count of `POST /api/cvs/:id/tailor` per active user |
| **Conversion (Core Action)** | Tailor-to-Export Rate (% of tailoring sessions followed by PDF export) | ≥ 70% | Client export event after tailor |
| **Retention** | Week-2 & Week-4 Returning Active Users (during active job search) | ≥ 40% W2 | Returning authenticated sessions |

---

## Product Quality & UX Guardrails

| Guardrail Metric | Why It Matters | Target |
| --- | --- | --- |
| **1-Page Fit Rate** | Ensures tailored CVs stay concise and recruiter-friendly | ≥ 85% of exported CVs fit on 1 A4 page |
| **CV Import Completion Rate** | Measures whether PDF/DOCX parsing saves time vs. causes frustration | ≥ 80% of imported CVs are kept (not deleted within 10 min) |
| **Tailor API Latency (p95)** | Instant feedback is a core advantage over slow LLM tools | `< 150 ms` p95 |
| **CI Pass Rate & Error Rate** | Keeps production stable as features iterate | `< 0.5%` 5xx server error rate; 100% green CI before merge |
