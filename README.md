# MarketPulse

MERN B2B sales and marketing intelligence platform — initial implementation.

## Local development

Requires Node.js 20+ and MongoDB. Copy .env.example to .env at repository root, set a strong JWT_SECRET and ADMIN_PASSWORD, and start MongoDB.

```bash
cd backend
npm install
npm run seed
npm run dev
```

In separate terminals:

```bash
cd frontend
npm install
npm run dev
```

```bash
cd demo-website
npm install
npm run dev
```

Workspace: http://localhost:5173. Demo: http://localhost:5174. API: http://localhost:4000. Sign in using the seeded admin credentials. Create a company and copy its MongoDB ID for demo tracking (available through the companies API).

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Implementation plan](IMPLEMENTATION.md)
- [Provisional decisions and limitations](docs/DECISIONS.md)

## Status

Initial source implementation; not yet runtime-verified. Includes authentication, resource APIs, basic dashboard, demo activity tracking, intent scoring, tasks and notifications. Campaign membership/attribution, complete detail views, full analytics, security hardening, integration tests and deployment remain pending. Do not expose this development build publicly.

Run the included scoring unit test with `cd backend && npm test`.
