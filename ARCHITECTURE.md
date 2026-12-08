# MarketPulse — Architecture

> **Status:** Target architecture derived from the supplied PROJECT DOCUMENTATION.docx. This is a design baseline, not evidence that these components are implemented.
>
> **Repository inspection:** The repository root currently contains only README.md. No application source, schemas, tests, or deployment configuration were available to inspect. Requirements below are source-derived; recommendations and unresolved decisions are labelled.

## 1. Purpose and scope

MarketPulse is an educational B2B sales and marketing intelligence platform. It centralizes target companies, contacts, leads, website engagement, buying-intent scores, campaigns, tasks, notifications, and analytics.

The specified primary stack is MERN:
- Frontend: React, JavaScript, HTML5, CSS3, Tailwind CSS or Bootstrap, React Router, Axios or Fetch, Recharts or Chart.js.
- Backend: Node.js, Express.js, REST APIs, JWT, bcrypt, Mongoose.
- Database: MongoDB Atlas or local MongoDB.
- Additional: Socket.IO for real-time notifications, Multer where file uploads apply, Git/GitHub, Postman.

The architecture remains a modular MERN application. Microservices, message brokers, third-party company enrichment, and mandatory AI infrastructure are not introduced because the brief does not require them.

## 2. Architectural principles

1. Backend services own business rules, authorization, and intent-score calculations.
2. Separate routes, controllers, middleware, services, models, and configuration.
3. Enforce role and record-level permissions on every protected API.
4. Use MongoDB references for related business entities; validate references.
5. Make activity ingestion idempotent so retries do not inflate intent scores.
6. Derive dashboard values from persisted records, not hardcoded frontend values.
7. Use server-side search, filtering, sorting, and pagination.
8. Persist notifications and use Socket.IO for live delivery.
9. Keep secrets in environment variables; never commit credentials.
10. Deliver in the project brief's staged milestones.

## 3. System context

### 3.1 Actors

| Actor | Responsibilities specified by the brief |
|---|---|
| Admin | Manage users/roles; view companies, leads, campaigns, application-wide analytics; manage settings |
| Sales Manager | View accounts; manage representatives; assign accounts/leads; monitor conversion and sales analytics |
| Sales Representative | Work assigned accounts/leads; update lead status; record notes/interactions; manage follow-up tasks |
| Marketing Manager | Create campaigns; define audiences; select companies; monitor campaign performance |
| Demonstration-site visitor | Visit the fictional ERP site and generate activity; may submit an enquiry |
| MarketPulse | Authenticate users, persist records, score intent, create notifications, aggregate analytics |

The demonstration visitor is not described as an authenticated MarketPulse workspace role. The brief permits simulated company identity or association through a demonstration form.

### 3.2 Context and system flow

Internal users → React workspace → HTTPS/JSON REST API → Express controllers and domain services → MongoDB.

Demonstration visitor → fictional ERP demonstration website → activity/enquiry endpoint on Express → activity persistence and intent-scoring service → MongoDB.

Business service → persist notification → Socket.IO event → authorized React client. On reconnect, the client retrieves notification history through the REST API.

React is the internal workspace. The separate demonstration ERP site sends activity to the backend. Express owns business rules and MongoDB persistence. Socket.IO delivers real-time notifications; notification history remains in MongoDB.

## 4. Logical architecture

### 4.1 React presentation layer

Responsibilities:
- Login, registration, profile, and password-change screens.
- Role-aware navigation and protected routes.
- Dashboard cards/charts, tables, filters, and pagination.
- Company list/detail and activity timeline.
- Contact, lead, campaign, task, and notification interfaces.
- Form validation, loading/error/success states, responsive layout.
- REST integration through Axios or Fetch.
- Socket.IO client for live notifications.

Suggested feature structure (proposed, not observed repository paths):

    frontend/src/
      app/                 # bootstrap and route configuration
      components/          # shared UI
      features/
        auth/ dashboard/ companies/ contacts/ leads/
        campaigns/ tasks/ notifications/ users/ profile/
      services/ hooks/ context/ utils/

Frontend guards improve navigation but do not replace backend authorization.

### 4.2 Express backend

Responsibilities:
- Expose REST endpoints.
- Verify JWTs and resolve authenticated users.
- Enforce role and record-scope authorization.
- Validate payloads, query parameters, and MongoDB IDs.
- Delegate business workflows to services.
- Persist through Mongoose models.
- Centralize errors and HTTP status handling.
- Emit Socket.IO notifications after business changes are persisted.

The brief's suggested backend structure:

    backend/
      config/
      models/
      controllers/
      routes/
      middleware/
      services/
      utils/
      app.js
      server.js

| Layer | Responsibility |
|---|---|
| Routes | HTTP method/path and middleware/controller mapping |
| Middleware | JWT authentication, role checks, validation, error handling |
| Controllers | Translate HTTP requests/responses; delegate work |
| Services | Scoring, assignment, campaign selection, tasks, notifications, analytics |
| Models | Mongoose schemas, references, validation, timestamps, indexes |
| Config | Database and application configuration |
| Utils | Shared helpers without domain ownership |

Business logic should not be embedded in route definitions.

### 4.3 MongoDB persistence

Collections named in the brief:
- Users
- Companies
- Contacts
- Leads
- Activities
- Campaigns
- CampaignAccounts
- Tasks
- Notifications

The brief requires Mongoose schemas, references, validation, timestamps, indexes, and avoidance of unnecessary duplication. It does not supply a finalized field-by-field schema; the logical relationships below are inferred from described workflows.

## 5. Domain model and relationships

### 5.1 Conceptual relationships

- One Company may have multiple Contacts.
- A Lead is associated with a Company and may be associated with a Contact.
- A Lead is assigned to a Sales Representative (User).
- Activities are associated with a Company or visitor identity; company-level scoring requires a resolvable Company.
- Campaigns target Companies through CampaignAccounts associations.
- Tasks are assigned to Users and may relate to a Company or Lead.
- Notifications are associated with recipient Users.
- Campaigns are created by a User.

This is a conceptual model. The brief does not prescribe every cardinality, exact field name, or optionality; confirm those in the database design.

### 5.2 Collection responsibilities

| Collection | Responsibility and fields/relationships implied by the brief |
|---|---|
| Users | Internal users, credentials, role, profile; assigned leads/tasks; created campaigns; received notifications |
| Companies | Name, website, industry, location, employee count, annual revenue, company size, status, intent score, created timestamp |
| Contacts | First/last name, email, phone, designation, company reference, created timestamp |
| Leads | Company and contact references, assigned representative, status, notes, follow-up relationship |
| Activities | Company ID or visitor ID, event type, page, timestamp, session ID, optional metadata |
| Campaigns | Name, description, target industry/location/minimum intent, dates, status, creator |
| CampaignAccounts | Campaign-to-company association; additional fields not specified |
| Tasks | Assignee, related company or lead, due date, status |
| Notifications | Recipient and notification event/details; exact schema not specified |

### 5.3 Candidate indexes (recommendations)

The brief requires indexes for frequently queried fields but does not prescribe exact indexes. Validate these against actual query patterns before creating them.

| Collection | Candidate index |
|---|---|
| Users | Unique normalized email if email is the login identifier |
| Companies | Name, industry, location, company size, status, intent score |
| Contacts | Company reference; email subject to uniqueness policy |
| Leads | Company reference, assigned representative, status |
| Activities | Company reference + timestamp; session/event deduplication key |
| Campaigns | Status, creator, start/end dates |
| CampaignAccounts | Unique campaign + company pair |
| Tasks | Assignee + status + due date; related lead/company |
| Notifications | Recipient + creation timestamp; read state if implemented |

## 6. Authentication and authorization

### 6.1 Authentication flow

1. User submits registration or login details in React.
2. React sends POST /api/auth/register or POST /api/auth/login.
3. Express validates input and delegates to the authentication service.
4. Registration checks account uniqueness, hashes the password with bcrypt, and stores the user.
5. Login verifies the supplied password against the stored hash.
6. On successful authentication, the backend issues a JWT.
7. React uses the token according to the chosen storage strategy.
8. Protected API middleware verifies the JWT and resolves the user.
9. Authorization checks role and record scope.
10. API returns permitted data or an appropriate 401/403 response.

JWT and bcrypt are specified. Token storage, expiry, refresh, revocation, and cookie policy are not specified and must be decided. Choose a secure token strategy; do not assume long-lived browser local storage is acceptable without a threat assessment.

### 6.2 Role permissions

| Capability | Admin | Sales Manager | Sales Representative | Marketing Manager |
|---|---:|---:|---:|---:|
| Manage users/roles | Yes | Not specified | Not specified | Not specified |
| View company accounts | All | Accounts | Assigned accounts | Select/target accounts |
| Assign companies/leads | Application oversight | Yes | No | Not specified |
| Manage lead progress | Oversight | Team visibility | Assigned leads | Not specified |
| Record notes/interactions | Not specified | Not specified | Yes | Not specified |
| Manage campaigns | View all | Not specified | Not specified | Yes |
| Analytics | Application-wide | Sales | Not specified | Marketing |
| Manage tasks | Not specified | Not specified | Follow-ups | Not specified |
| System settings | Yes | No | No | No |

“Not specified” is not an implicit grant. Finalize the matrix before coding. Backend checks must enforce both role and record scope (for example, a representative's assignment to a lead).

## 7. Core business workflows

### 7.1 Account, contact, and lead lifecycle

Create company → persist company → add contacts → create lead → associate company/contact → assign representative → record notes/interactions → update lead stage.

If the lead is not yet Converted or Lost, schedule a follow-up task and continue the sales workflow. Converted leads are recorded as converted; unsuccessful opportunities are marked Lost.

Lead stages: New, Contacted, Qualified, Proposal, Negotiation, Converted, Lost. The brief lists stages but not transition restrictions; define a transition policy.

### 7.2 Demonstration website activity ingestion

The demo ERP site includes Homepage, Product, Pricing, About, Contact, and brochure download. Events specified:

| Event | Points |
|---|---:|
| Homepage Visit | +5 |
| Product Page Visit | +10 |
| Pricing Page Visit | +20 |
| Brochure Download | +15 |
| Contact Form Submission | +30 |
| Repeated Website Visits | +10 |

Flow:
1. Visitor opens a page or performs a tracked action.
2. Demo-site tracking creates an event payload.
3. Payload carries company ID or visitor ID, event type, page, timestamp, session ID, and optional metadata.
4. Demo site posts to MarketPulse activity endpoint.
5. Backend validates event and identity association.
6. Backend checks duplicate processing.
7. Backend stores event.
8. Backend triggers company intent calculation.
9. Company timeline can retrieve event.

The brief permits simulated company identity or a demonstration form. It explicitly says commercial-grade anonymous visitor identification and IP-based company enrichment are not expected. Do not claim reliable anonymous company identification without a specified association mechanism.

Contact-form submission must record an activity. Automatic lead creation is optional and needs a defined field/assignment policy.

### 7.3 Intent scoring

The brief specifies additive weights, a maximum of 100, and classifications:
- 0–39: Low Intent
- 40–69: Medium Intent
- 70–100: High Intent

A direct interpretation of the specified cap is:

    rawScore = sum(points for accepted, non-duplicate activities)
    intentScore = min(rawScore, 100)

    if intentScore <= 39: Low Intent
    else if intentScore <= 69: Medium Intent
    else: High Intent

The backend calculates scores; the company list/detail exposes score and breakdown. The brief requires duplicate-event protection.

Unresolved scoring rules: “Repeated Website Visits” +10 has no defined threshold or frequency. The brief also does not define score decay, negative weights, reset windows, or lifetime vs rolling scoring. Decide these before implementation; do not invent them.

Recommended idempotency: use a stable event identifier stored with the activity and protected by a uniqueness constraint, after validating retry and trust-boundary behaviour. The brief requires deduplication but does not specify the key.

### 7.4 Campaign targeting and performance

Campaign fields: name, description, target industry/location, minimum intent score, start/end dates, status (Draft/Active/Completed), creator.

Flow:
1. Marketing Manager creates campaign criteria.
2. Backend validates dates, criteria, and permissions.
3. Backend queries matching companies.
4. UI displays candidate audience.
5. Manager selects companies.
6. Backend stores associations in CampaignAccounts.
7. Campaign detail displays selected accounts.
8. Enquiries and converted leads are aggregated using agreed attribution.

Required metrics: targeted companies, targeted contacts, enquiries, converted leads, conversion rate. Email delivery and advertising integrations are not mandatory; engagement can be simulated or recorded through the demo site.

The brief does not decide whether audience membership is a live query or snapshot, or how conversions are attributed. CampaignAccounts suggests explicit associations; snapshot membership is a reasonable recommendation but must be confirmed.

### 7.5 Tasks and notifications

Task statuses: Pending, In Progress, Completed, Overdue.

Notification triggers:
1. High-intent company identified.
2. New lead assigned.
3. Follow-up task approaching due date.
4. Lead status changes.
5. Campaign reaches target.

Recommended handling:
1. Persist the domain change.
2. Create notification record for the intended recipient(s).
3. Emit Socket.IO event to authorized user session(s).
4. Update connected client.
5. Fetch persisted notification history after reconnect.

The brief does not define delivery guarantees, retry queues, read state, or recipient rules for every trigger.

## 8. Analytics architecture

Required dashboard metrics:
- Total companies, contacts, leads.
- High-intent accounts and active campaigns.
- Converted leads and conversion rate.
- Revenue pipeline (estimated value of open opportunities).

Required charts:
- Leads by status.
- Companies by industry.
- Monthly lead generation.
- Campaign performance.
- High-intent companies.
- Sales representative performance.

Request flow:
React Dashboard → GET /api/analytics/dashboard → analytics controller → analytics service → MongoDB aggregation pipelines/indexed queries → metric and chart series → JSON response → React charts/cards.

Dashboard data must come from backend/database records, update when underlying data changes, and respect role scope. The brief recommends MongoDB aggregation pipelines.

Metric definitions still required: conversion-rate denominator, pipeline value field/currency, attribution when a lead belongs to multiple campaigns, and reporting time zone/date boundaries. Do not fabricate missing revenue or attribution fields.

## 9. API architecture

Initial endpoint references from the project brief:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/users | Get users |
| GET | /api/companies | Get companies |
| POST | /api/companies | Create company |
| GET | /api/companies/:id | Company details |
| PUT | /api/companies/:id | Update company |
| DELETE | /api/companies/:id | Delete company |
| GET | /api/contacts | Get contacts |
| POST | /api/contacts | Create contact |
| GET | /api/leads | Get leads |
| POST | /api/leads | Create lead |
| PUT | /api/leads/:id | Update lead |
| GET | /api/activities | Get activities |
| POST | /api/activities | Record activity |
| GET | /api/campaigns | Get campaigns |
| POST | /api/campaigns | Create campaign |
| GET | /api/tasks | Get tasks |
| POST | /api/tasks | Create task |
| GET | /api/notifications | Get notifications |
| GET | /api/analytics/dashboard | Dashboard analytics |

The module descriptions imply further operations (password change, profile update, campaign update/archive, task status update, contact update/delete, company timeline, campaign company selection). Exact paths/payloads are not specified; design them before implementation.

Recommended API conventions:
- JSON bodies and consistent validation errors.
- 401 unauthenticated; 403 forbidden; 404 missing resource; 400/422 invalid input; 500 unexpected error.
- Validated server-side pagination/filter/sort.
- Validate ObjectIds.
- Never return password hashes or secrets.
- Version APIs if independently versioned clients become necessary; not a brief requirement.

## 10. Security, reliability, performance

Explicit security requirements: bcrypt password hashing, protected private APIs, backend input validation, RBAC, no sensitive fields in responses, secrets in environment variables, ObjectId validation, prevention of unauthorized modification, backend authorization.

Additional recommendations: restrictive CORS, HTTPS in deployment, request size/rate limits for auth and public event ingestion, normalized/validated fields, safe file upload type/size/storage controls if Multer is used, structured logs without credentials, and audit records for sensitive admin changes if needed.

Reliability/performance requirements: server-side pagination, optimized frequent MongoDB queries, fewer unnecessary API calls/re-renders, centralized errors, handling invalid requests/missing records, and live dashboard values from persisted data.

Recommended controls:
- Index actual query patterns and inspect query plans.
- Make activity ingestion idempotent.
- Ensure activity persistence and score updates cannot silently diverge; use a transaction or recoverable recomputation strategy appropriate to the MongoDB deployment.
- Persist notification before emitting Socket.IO.
- Handle reconnects by fetching stored notifications.
- Explicitly handle database outages and request timeouts.

## 11. Deployment view

The brief requires a deployed application and .env.example, but does not choose hosting provider, topology, domain, CI/CD, or production sizing.

Logical deployment units:
1. React frontend.
2. Node.js/Express API.
3. MongoDB Atlas or managed/self-hosted MongoDB.
4. Socket.IO endpoint served by backend or compatible endpoint.
5. ERP demonstration website.

Configuration categories for .env.example (placeholders only): MongoDB URI, JWT signing secret and token settings, frontend/API origins and CORS origins, runtime environment and port, and optional file/AI provider configuration only if adopted. Never commit actual secrets.

## 12. Optional AI extensions

The brief labels these optional:
- LLM-based account activity summary.
- AI sales assistant.
- Natural-language search translated into filters.
- Advanced scoring using frequency, recency, company size, and prior interactions.
- AI campaign content generation.

Do not make core workflows depend on an LLM. Add an integration boundary only when an extension is selected, with access controls and explicit treatment of data sent to external providers.

## 13. Open architecture decisions

| Topic | Brief statement | Decision needed |
|---|---|---|
| JWT | JWT required | Storage, expiry, refresh, revocation |
| Registration | Register and admin user management | Open or admin-controlled |
| Repeat visit | +10 points | Threshold, time window, bonus frequency |
| Intent | Additive weights, cap 100 | Lifetime vs rolling; decay/reset |
| Deduplication | Prevent duplicate processing | Event identity and unique key |
| Visitor mapping | Simulated identity/form allowed | Exact association flow |
| Enquiry | May optionally create lead | Required fields, duplicate and assignment rules |
| Campaign audience | Criteria and selected accounts | Snapshot vs dynamic |
| Attribution | Enquiries/conversions required | Attribution across campaigns |
| Pipeline | Estimated value of open opportunities | Amount/currency source fields |
| RBAC | Four roles and broad responsibilities | Per-endpoint and record-level matrix |
| Notifications | Trigger types listed | Recipients and read state |
| Uploads | Multer where applicable | Storage and validation |
| Hosting | Deployment required | Provider, environments, CI/CD |

## 14. Traceability

| Architecture area | Brief sections |
|---|---|
| Context/objectives | 1–3 |
| Stack | 4 |
| Roles | 5 |
| Functional modules | 6 |
| Pages/navigation | 7 |
| Collections/relationships | 8 |
| APIs/backend structure | 9 |
| Frontend | 10 |
| Non-functional requirements | 11 |
| Optional AI | 12 |
| Milestones/testing/deliverables | 13–15 |
| Evaluation and outcome | 16–17 |
| Development instructions | 18 |

## 15. Architecture readiness checklist

Before feature implementation is considered ready:
- Agree Mongoose schemas and ERD.
- Approve role and record-level permission matrix.
- Define JWT lifecycle and secret handling.
- Define activity event identity/deduplication.
- Define repeated-visit scoring and score time horizon.
- Define campaign membership and attribution.
- Define analytics formulas.
- Document API request/response contracts.
- Create .env.example without secrets.
- Add tests for the end-to-end workflow.

**Conclusion:** For the scope in the brief, MarketPulse is a modular MERN application: React presentation layer, Express REST API organized around domain services, MongoDB persistence, and Socket.IO notification delivery. Its core loop is account management → contacts/leads → engagement capture → intent scoring → campaign targeting/follow-up → analytics.
