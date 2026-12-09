# Provisional implementation decisions

- Admin-only registration; bootstrap admin via environment variables.
- Two-hour JWT in sessionStorage; logout/password change invalidates all tokens via tokenVersion. Socket revocation still needs hardening.
- Representatives restricted to assigned companies/leads/tasks and associated contacts. Managers currently have global read scope; team hierarchy not implemented.
- Lifetime scoring, capped at 100; repeated-visit bonus disabled until threshold is approved.
- Unique event ID; score recomputed on retry. Public company-ID simulation is development-only and must be replaced with signed demo identity before public deployment.
- Revenue uses lead value, conversion rate = converted / all leads; currency not finalized.
- Reference-bearing deletion disabled until archive policy is finalized.
- Campaign audience/attribution, remaining charts, due-date alerts, full role matrix and integration tests are pending.
