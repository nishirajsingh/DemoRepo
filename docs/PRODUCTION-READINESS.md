# Production readiness

This patch fixes the Users effect cleanup crash, cancels list requests, prevents duplicate form submissions, validates registration on both sides, handles duplicate email conflicts and adds a render error boundary. Registration remains admin-only. The actual local HTTP 400 response was not supplied.

Before production: complete secure activity ingestion, record-level authorization, socket session revocation, campaign targeting, reference-safe archival, secret management, TLS, dependency lockfiles and audit, integration and browser tests, CI, logging/monitoring, backups and deployment verification. This patch does not certify production readiness. Run backend npm test and frontend npm run build, then test user creation and navigation with a running MongoDB instance.
