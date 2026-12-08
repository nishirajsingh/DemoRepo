# MarketPulse — Implementation Plan

> **Status:** Build plan derived from the supplied PROJECT DOCUMENTATION.docx. It describes how to implement the requirements; it is not proof that the repository already contains the implementation.
>
> **Repository inspection:** The repository root contained only README.md when this plan was prepared. No frontend/backend source, schemas, tests, or deployment configuration were available to inspect. This is a source-grounded implementation blueprint, not a code audit.

## 1. Goal and scope

Build MarketPulse as a MERN B2B sales and marketing intelligence platform. Implement small, verifiable increments and preserve the seven development milestones in the project brief.

Core scope:
- Authentication and role-based authorization.
- Company/account management.
- Contacts and leads.
- Demonstration ERP website and activity tracking.
- Backend buying-intent scoring.
- Campaign management and company targeting.
- Analytics dashboard.
- Tasks and notifications using Socket.IO.
- Responsive React UI, testing, and deployment.

Optional extensions, after core scope:
- AI account summary.
- AI sales assistant.
- Natural-language search.
- Advanced intent scoring.
- AI campaign generator.

Do not make optional AI features prerequisites for the core platform.

## 2. Decisions required before dependent implementation

The brief leaves these behaviours open. Agree them rather than silently inventing rules:

1. Registration policy: open registration or admin-created users.
2. JWT storage, expiry, refresh, and revocation.
3. Exact role-to-endpoint and record-level permission matrix.
4. Repeated-visit threshold and +10 bonus frequency.
5. Intent-score horizon: lifetime or rolling window.
6. Activity event identifier and deduplication strategy.
7. Visitor-to-company association method on the demo site.
8. Whether an enquiry creates a lead (optional in the brief).
9. Campaign audience snapshot vs dynamic recalculation.
10. Campaign conversion attribution for leads linked to multiple campaigns.
11. Revenue-pipeline value field/currency and conversion-rate denominator.
12. Notification recipient rules and read/unread behaviour.

Record decisions in the project design log before implementing affected workflows.

## 3. Suggested repository layout

This is a proposed organization, not an observed current tree. The brief specifies MERN and suggests the backend folders.

    MarketPulse/
      frontend/
        src/
          app/
          components/
          features/
            auth/ dashboard/ companies/ contacts/ leads/
            campaigns/ tasks/ notifications/ users/ profile/
          services/ hooks/ context/ utils/
      backend/
        config/ models/ controllers/ routes/
        middleware/ services/ utils/
        app.js
        server.js
      demo-website/
        src/ pages/ components/ services/
      docs/
        ARCHITECTURE.md
        IMPLEMENTATION.md
      .gitignore
      README.md
      .env.example

The demo site may also be hosted separately; the brief does not mandate a monorepo.

## 4. End-to-end application flow

Admin manages users and roles → create target companies → associate contacts → create and assign leads → sales team manages interactions.

In parallel, a visitor uses the demo ERP website → activity event reaches backend → validate, deduplicate, and persist → recalculate company intent → if high intent, persist and emit notification → sales prioritizes account and schedules follow-up.

Marketing selects target accounts → campaign engagement and outcomes are recorded. Lead status/conversion is updated. Analytics aggregates persisted outcomes for managers.

### Protected API request flow

1. React calls a service function.
2. Express receives the request.
3. JWT middleware authenticates the user.
4. Authorization middleware checks role and record scope.
5. Validation middleware checks body, query, route parameters, and ObjectIds.
6. Controller delegates to a domain service.
7. Service applies business rules and accesses MongoDB through Mongoose.
8. Controller returns JSON.
9. Central error middleware handles unexpected failures.

The public demo-site event endpoint has a different access boundary from internal workspace APIs. Validate the event and apply abuse controls; do not expose internal management endpoints to anonymous visitors.

## 5. Milestone 1 — Requirement analysis, UI planning, database design

### Tasks
1. Review the problem statement and functional modules.
2. Write user stories for Admin, Sales Manager, Sales Representative, and Marketing Manager.
3. Map pages: Login, Register, Dashboard, Companies, Company Details, Contacts, Leads, Campaigns, Campaign Details, Tasks, Notifications, User Management, Profile.
4. Wireframe list, detail, create/edit, and dashboard screens.
5. Design MongoDB ERD and Mongoose schemas.
6. Define role and record-scope permissions.
7. Resolve the decisions in Section 2.
8. Convert the reference API list into request/response contracts.

### Deliverables
- Problem understanding and workflow.
- UI wireframes.
- Database design and ERD.
- API contract draft.
- Permission matrix and unresolved-decision log.

### Exit checks
- Each required module has a user flow.
- Every entity has agreed ownership and relationships.
- Each role has explicit permissions.
- Intent scoring and campaign metrics have defined formulas.

## 6. Milestone 2 — Frontend foundation

### Tasks
1. Initialize React.
2. Configure React Router.
3. Build global layout, navigation, responsive shell, and reusable forms/tables.
4. Create feature pages and route placeholders.
5. Add shared Axios/Fetch API client.
6. Implement loading, empty, validation, success, and error states.
7. Add frontend auth state and protected route behaviour.
8. Add server-driven pagination, filtering, sorting, and debounced search where appropriate.
9. Add chart components using Recharts or Chart.js.

| Page | Capability |
|---|---|
| Login/Register | Authentication |
| Dashboard | Metrics and charts |
| Companies | Search, filter, sort, paginate, manage accounts |
| Company Details | Company data, contacts, score breakdown, activity timeline |
| Contacts | Contact management and company association |
| Leads | Assignment, status, notes, follow-ups |
| Campaigns | Create/manage campaigns and define audience |
| Campaign Details | Selected companies and performance |
| Tasks | Assigned, pending, overdue, completed follow-ups |
| Notifications | History and real-time updates |
| User Management | Admin user/role management |
| Profile | Profile and password change |

### Exit checks
- All required pages are navigable.
- Loading, empty, and error states exist.
- Collection tables are ready for server-side pagination.
- No production dashboard metric is hardcoded.
- Frontend route guards are not treated as the security boundary.

## 7. Milestone 3 — Backend foundation and persistence

### Tasks
1. Initialize Node.js and Express.
2. Configure Mongoose and MongoDB connection.
3. Load configuration from environment variables.
4. Create config/models/controllers/routes/middleware/services/utils.
5. Add centralized error and 404 handling.
6. Add request and ObjectId validation.
7. Define schemas/references for required collections.
8. Add timestamps, required-field validation, and agreed indexes.
9. Implement CRUD APIs for companies, contacts, leads, tasks, and campaigns.
10. Add server-side search, filters, sort, and pagination.
11. Test APIs independently with Postman.

### Suggested collection dependency order
1. Users
2. Companies
3. Contacts
4. Leads
5. Activities
6. Campaigns
7. CampaignAccounts
8. Tasks
9. Notifications

This is a practical dependency order, not a claim about an existing database.

### Exit checks
- MongoDB connection failures are handled.
- Schemas validate required fields and references.
- Invalid ObjectIds/missing records return controlled errors.
- List APIs paginate/filter on the server.
- Route handlers delegate business rules to services.
- API tests cover success and invalid-input paths.

## 8. Milestone 4 — Authentication and authorization

### Registration flow
1. User submits registration.
2. React sends POST /api/auth/register.
3. Express validates and normalizes input.
4. Authentication service checks account uniqueness.
5. Password is hashed with bcrypt.
6. User and role are stored in MongoDB.
7. API returns registration result or validation error.

### Login/protected request flow
1. User submits credentials.
2. Backend looks up account.
3. Backend compares password with bcrypt hash.
4. On success, backend issues JWT according to agreed token policy.
5. React uses token according to selected storage strategy.
6. Middleware verifies token signature/expiry.
7. Authorization checks role and record assignment.
8. API returns only permitted fields.

### Required protections
- Never store plaintext passwords.
- Never return password hashes.
- Never rely only on React route guards.
- Protect private APIs with backend middleware.
- Check record-level access for assigned leads/companies.
- Store signing secrets in environment variables.

### Exit tests
- Valid and invalid registration.
- Duplicate registration.
- Correct and incorrect login.
- Missing, malformed, and expired JWT.
- Role denied for restricted action.
- Representative attempting to access unassigned record.
- Password change and subsequent login behaviour.

Registration policy and token lifecycle must be settled before release.

## 9. Milestone 5 — Core business functionality

### 9.1 Company/account management

Flow:
1. Authorized user opens Companies.
2. React requests list with search/filter/sort/page parameters.
3. Backend validates parameters and queries MongoDB.
4. User creates or edits company.
5. Backend validates and persists.
6. Frontend refreshes list/detail data.

Fields specified: name, website, industry, location, employee count, annual revenue, company size, status, intent score, created timestamp.

Acceptance checks:
- Create, view, update, delete/archive according to agreed policy.
- Search by name.
- Filter by industry, location, size, and status.
- Sort by intent score and revenue.
- Server-side pagination.
- New company appears in listing.

### 9.2 Contact management

Flow:
1. User opens company or Contacts.
2. User creates contact and selects company.
3. Backend validates company reference.
4. Contact is persisted.
5. Company detail shows associated contact.

Fields: first/last name, email, phone, designation, company ID, created timestamp.

Acceptance checks: add/edit/delete/search/list; list contacts by company; reject invalid company reference.

### 9.3 Lead management

Flow:
1. Authorized user creates lead.
2. Lead is linked to company and contact as applicable.
3. Lead is assigned to sales representative.
4. Representative views assigned leads.
5. Representative records notes/interactions and schedules follow-up.
6. Representative updates status.
7. Sales Manager monitors team leads/conversion.

Stages: New, Contacted, Qualified, Proposal, Negotiation, Converted, Lost.

Acceptance checks:
- References resolve.
- Assignment persists.
- Representatives see only authorized leads.
- Status changes persist.
- Tasks can link to leads.
- Converted/Lost outcomes feed analytics.

### 9.4 Website activity tracking

Demo website pages: Homepage, Product, Pricing, About, Contact, brochure download.

Events: Homepage Visit, Product Page Visit, Pricing Page Visit, Brochure Download, Contact Form Submission, Repeated Visit.

Flow:
1. Visitor opens page or performs tracked action.
2. Demo-site tracking creates event payload.
3. Payload carries company ID or visitor ID, event type, page, timestamp, session ID, and optional metadata.
4. Demo site posts to MarketPulse activity endpoint.
5. Backend validates event and identity association.
6. Backend checks duplicate processing.
7. Backend stores event.
8. Backend triggers company intent calculation.
9. Company timeline can retrieve event.

The brief allows simulated company identity or a demo form. It does not expect commercial-grade anonymous identification or IP-based enrichment. Contact enquiry must record activity; automatic lead creation is optional.

Acceptance checks:
- Required event types recorded.
- Correct simulated company/visitor association.
- Duplicate submissions do not score twice.
- Timeline displays stored events.
- Invalid events rejected.
- Visitor endpoint cannot access internal management APIs.

### 9.5 Buying-intent scoring

| Activity | Points |
|---|---:|
| Homepage Visit | 5 |
| Product Page Visit | 10 |
| Pricing Page Visit | 20 |
| Brochure Download | 15 |
| Contact Form Submission | 30 |
| Repeated Website Visits | 10 |

Bands: 0–39 Low; 40–69 Medium; 70–100 High. Maximum score 100.

Recommended direct interpretation:

    acceptedEvents = validated, non-duplicate activities
    rawScore = sum(points for acceptedEvents)
    intentScore = min(rawScore, 100)
    classification = Low (0–39), Medium (40–69), High (70–100)

Flow:
1. Activity service accepts valid event.
2. Deduplication check.
3. Persist activity.
4. Recompute score or apply contribution idempotently.
5. Cap at 100.
6. Update company intent score.
7. Expose score and breakdown through company APIs.
8. If high intent is newly identified, create notification according to agreed trigger policy.

Open decisions: repeat-visit threshold/frequency, lifetime vs rolling score, decay/reset, score effect of corrected/deleted activity, and recovery if activity persists but score update fails. Do not ship an arbitrary repeat threshold.

Acceptance checks:
- Backend is authoritative.
- Every accepted event follows configured weight.
- Duplicate events do not add points twice.
- Score never exceeds 100.
- Test boundaries 39/40 and 69/70.
- Company list/detail shows score and breakdown.

### 9.6 Campaign management

Fields: campaign name, description, target industry/location, minimum intent score, start/end dates, status, creator. Statuses: Draft, Active, Completed.

Flow:
1. Marketing Manager creates campaign criteria.
2. Backend validates dates, criteria, and permissions.
3. Backend queries matching companies.
4. UI displays candidate audience.
5. Manager selects companies.
6. Backend stores associations in CampaignAccounts.
7. Campaign detail displays selected accounts.
8. Enquiries and converted leads are aggregated using agreed attribution.

Required metrics: total targeted companies, targeted contacts, enquiries, converted leads, conversion rate.

Email delivery and advertising integrations are not mandatory. Engagement may be simulated or recorded through the demo site.

Acceptance checks: create/edit/delete or archive; define audience; select and view associated companies; track status; calculate required performance metrics.

Open decisions: snapshot vs dynamic membership and campaign conversion attribution.

## 10. Milestone 6 — Analytics, tasks, notifications

### 10.1 Analytics dashboard

Required metrics:
- Total companies, contacts, leads.
- High-intent accounts, active campaigns.
- Converted leads, conversion rate.
- Revenue pipeline (estimated value of open opportunities).

Required charts:
- Leads by status.
- Companies by industry.
- Monthly lead generation.
- Campaign performance.
- High-intent companies.
- Sales representative performance.

Flow:
1. React requests dashboard data.
2. Backend authenticates and authorizes.
3. Analytics service runs MongoDB aggregation pipelines/indexed queries.
4. Service applies role/team scope.
5. API returns metrics and chart series.
6. React renders cards/charts.
7. Refresh strategy reflects underlying data changes.

Acceptance: no hardcoded production metrics; API-backed values; actual database records; role scope; verify aggregates against known test fixtures.

Definitions still needed: conversion denominator, revenue source/amount, campaign attribution, monthly time zone.

### 10.2 Task management

Features: create task, assign user, link company/lead, due date, update status, complete task, list pending/overdue.

Statuses: Pending, In Progress, Completed, Overdue.

Flow:
1. Authorized user creates task and selects assignee.
2. Backend validates assignee and optional company/lead.
3. Task is saved.
4. Assignee views tasks.
5. User updates status/completes task.
6. Overdue state is evaluated from due date and completion state.
7. Approaching due date can trigger notification.

Acceptance: creation/assignment, association, due date/status persistence, correct pending/completed/overdue views, authorization for task modification.

The brief does not say whether Overdue is stored or derived; choose one consistent model.

### 10.3 Notifications and Socket.IO

Triggers: high-intent company, new lead assignment, approaching task due date, lead status change, campaign reaches target.

Flow:
1. Domain service persists triggering change.
2. Determine intended recipient(s).
3. Persist notification in MongoDB.
4. Emit Socket.IO event to authorized recipient session/room.
5. React receives and displays notification.
6. Notifications API supplies history after refresh/reconnect.

Acceptance: each trigger creates persistent record; connected authorized user receives event; history survives reconnect; users cannot subscribe to another user's private stream; duplicate domain events do not create unintended duplicate notifications.

## 11. Milestone 7 — Testing and deployment

### 11.1 Required tests from the brief
1. Registration valid/invalid.
2. Login correct/incorrect.
3. Unauthorized API access.
4. Role permissions.
5. Company create/update/delete.
6. Contact and lead management.
7. Activity recording.
8. Intent-score calculation.
9. Campaign creation/filtering.
10. Dashboard analytics.
11. Task creation/completion.
12. Notification generation.

Additional recommended tests: pagination/sorting, invalid ObjectIds, missing references, activity retries, score cap/boundaries, Socket.IO auth/reconnect, frontend API failures, campaign attribution, and date-boundary analytics.

Use Postman for backend API tests as required. The brief does not mandate a particular automated test framework.

### 11.2 Deployment checklist

The brief requires a working deployment, GitHub repository, .env.example, Postman collection, documentation, presentation, and demo video. It does not specify hosting provider.

Before deployment:
- Configure frontend, backend, and MongoDB environments.
- Put secrets in hosting configuration, not source control.
- Configure production CORS and HTTPS.
- Configure MongoDB credentials/network access.
- Verify Socket.IO hosting/connection settings.
- Ensure public demo site can call only intended event endpoint.
- Run API and frontend smoke tests.
- Check repository for credentials/private data.
- Record deployed URL and setup instructions.

### 11.3 Final deliverables

| Deliverable | Expected content |
|---|---|
| GitHub repository | Frontend and backend source |
| Project documentation | Features and architecture |
| Database design | Collections and relationships |
| API documentation | Endpoints and request/response |
| Postman collection | Backend API testing |
| .env.example | Safe sample configuration |
| Deployed application | Working URL |
| Presentation | Implementation explanation |
| Demo video | End-to-end walkthrough |

## 12. Recommended implementation order

| Order | Work item | Dependency |
|---:|---|---|
| 1 | Requirements, wireframes, ERD, permission matrix | Project brief |
| 2 | React/Express scaffolding | 1 |
| 3 | MongoDB connection and models | 1, 2 |
| 4 | Authentication and authorization | 3 |
| 5 | Company management | 3, 4 |
| 6 | Contacts and leads | 5 |
| 7 | Demo site and activity ingestion | 5 |
| 8 | Intent scoring and deduplication | 7 |
| 9 | Campaign targeting and CampaignAccounts | 5, 6, 8 |
| 10 | Tasks and notification persistence | 4, 6 |
| 11 | Socket.IO delivery | 10 |
| 12 | Analytics and dashboard | 5–11 |
| 13 | Integration tests, security review, bug fixes | 1–12 |
| 14 | Deployment and final deliverables | 13 |

This is a recommended dependency order, not a rule that only one module can be developed at a time.

## 13. Definition of done

A module is not complete just because its screen exists. It needs:
- Working backend API.
- Server-side validation and authorization.
- Persistent database behaviour.
- Correct relationship handling.
- Loading, empty, success, and error UI states.
- Tests for normal and failure paths.
- No hardcoded values where database data is required.
- Documentation matching actual implementation.

The core demonstration is complete when the team can show:
1. Admin creates users and target companies.
2. Contacts are associated with companies.
3. Sales representatives manage assigned leads/interactions.
4. Demo website records visitor activity.
5. Backend calculates buying-intent scores.
6. High-intent accounts are prioritized.
7. Marketing creates campaigns targeting relevant companies.
8. Sales representatives receive notifications and manage follow-ups.
9. Managers review actual data in analytics dashboards.

## 14. Risks and controls

| Risk | Impact | Control |
|---|---|---|
| UI built before data relationships | Rework and inconsistent references | Complete ERD/schemas first |
| Frontend-only authorization | Direct API access bypasses UI | Backend JWT/RBAC |
| Duplicate activity events | Inflated scores | Idempotent ingestion |
| Undefined repeat-visit rule | Arbitrary scores | Decide threshold/window |
| Campaign attribution ambiguity | Misleading conversion metrics | Define attribution and fixtures |
| Hardcoded dashboard | Metrics do not reflect records | Backend aggregation |
| Unscoped queries | Cross-team data exposure | Record-level authorization |
| Emit before persistence | Lost notification history | Persist then emit; fetch on reconnect |
| Committed secrets | Credential compromise | .env.example, secret scanning |
| AI added too early | Complexity before core workflows | Defer until core acceptance |

**Conclusion:** Implement in validated increments: data design and backend security → account/lead workflows → activity and intent scoring → campaign operations → tasks/notifications → analytics → integration testing and deployment. The brief defines the requirements; the team must still resolve the listed decisions and verify features against running code.
