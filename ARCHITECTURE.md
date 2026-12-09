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


---

## 16. High-level architecture diagram

The diagrams below describe the **proposed target architecture** from the project brief. They do not represent deployed infrastructure or verified source-code modules.

### 16.1 System context — who interacts with MarketPulse?

```mermaid
flowchart LR
    Admin[Admin]
    SalesManager[Sales Manager]
    SalesRep[Sales Representative]
    MarketingManager[Marketing Manager]
    Visitor[Demonstration-site visitor]

    subgraph MarketPulse[MarketPulse platform]
        Workspace[React workspace]
        API[Node.js and Express REST API]
        Domain[Business services]
        DB[(MongoDB)]
        Realtime[Socket.IO notifications]
    end

    DemoSite[Fictional ERP demonstration website]

    Admin --> Workspace
    SalesManager --> Workspace
    SalesRep --> Workspace
    MarketingManager --> Workspace

    Workspace -->|HTTPS JSON requests| API
    API --> Domain
    Domain <--> DB
    Domain -->|Persist notification, then publish event| Realtime
    Realtime -->|Authorized live event| Workspace

    Visitor --> DemoSite
    DemoSite -->|Activity and enquiry events| API
    API -->|Validated event| Domain
```

**Boundary interpretation**
- Internal users operate the React workspace.
- Visitors interact with the separate fictional ERP demonstration website.
- The demonstration site submits activity/enquiry events to the backend; it is not the internal workspace.
- The Express API is the business-rule and authorization boundary.
- MongoDB stores application records and notification history.
- Socket.IO provides live notification delivery. The client can retrieve persisted notification history through REST after reconnecting.

### 16.2 Container view — runtime responsibilities and communication

```mermaid
flowchart TB
    subgraph Clients[Client layer]
        Browser[Browser: React application]
        DemoBrowser[Browser: ERP demo website]
    end

    subgraph Application[Application layer]
        React[React UI<br/>React Router, reusable components]
        Demo[Demo website<br/>tracked pages and visitor actions]
        REST[Express REST API<br/>routes and controllers]
        Auth[Authentication and authorization middleware<br/>JWT, role and record scope]
        Services[Domain services<br/>accounts, leads, activities, scoring,<br/>campaigns, tasks, analytics]
        Socket[Socket.IO server]
    end

    subgraph Data[Persistence layer]
        Mongo[(MongoDB<br/>Users, Companies, Contacts, Leads,<br/>Activities, Campaigns, CampaignAccounts,<br/>Tasks, Notifications)]
    end

    Browser --> React
    DemoBrowser --> Demo
    React -->|JSON over HTTPS| REST
    Demo -->|Activity/enquiry JSON| REST
    REST --> Auth
    Auth --> Services
    Services <--> Mongo
    Services -->|Persist notification before emit| Socket
    Socket -->|Live event| React
    React -->|REST history after reconnect| REST
```

**Communication contracts**
- React ↔ Express: JSON REST API over HTTPS in deployment.
- Demo website → Express: activity/enquiry submission. The visitor/company association must use the simulated identity or demonstration form allowed by the brief.
- Express services ↔ MongoDB: Mongoose models and queries/aggregations.
- Express Socket.IO → React: authorized real-time notification events.
- React → Express: notification-history retrieval after reconnect.

The brief specifies REST APIs, JWT, bcrypt, Mongoose, MongoDB, and Socket.IO. It does not specify a hosting provider, separate deployment products, API gateway, queue, or microservice topology.

### 16.3 Backend component view — request processing in depth

```mermaid
flowchart TD
    Request[Incoming HTTP request]
    Router[Express route]
    PublicCheck{Public demo event<br/>or protected workspace API?}
    JWT[JWT authentication middleware]
    RBAC[Role and record-scope authorization]
    Validate[Request validation<br/>payload, query, ObjectId]
    Controller[Controller]
    Service[Domain service]
    Model[Mongoose model / repository access]
    Mongo[(MongoDB)]
    Error[Central error handler]
    Response[JSON response]

    Request --> Router
    Router --> PublicCheck
    PublicCheck -->|Protected workspace API| JWT
    JWT --> RBAC
    RBAC --> Validate
    PublicCheck -->|Public event endpoint| Validate
    Validate --> Controller
    Controller --> Service
    Service --> Model
    Model <--> Mongo
    Service --> Response
    Router -. invalid or failed request .-> Error
    JWT -. 401 .-> Error
    RBAC -. 403 .-> Error
    Validate -. 400/422 .-> Error
    Service -. unexpected failure .-> Error
    Error --> Response
```

**Processing rules**
1. Route definitions map HTTP methods and paths to middleware and controllers; business rules do not live in route declarations.
2. Protected workspace APIs authenticate the caller and authorize both role and record scope.
3. The demo activity endpoint uses its own public-ingestion validation boundary; it must not grant access to internal management operations.
4. Controllers translate HTTP input/output and delegate business logic to domain services.
5. Services enforce workflows and use Mongoose models for persistence.
6. Central error handling converts expected validation/authentication failures and unexpected errors into controlled responses.

### 16.4 Domain component view — how modules collaborate

```mermaid
flowchart LR
    subgraph Identity[Identity and access]
        Auth[Auth service]
        Users[User management]
        Policy[Role and record-scope checks]
    end

    subgraph CRM[Account and sales domain]
        Companies[Company service]
        Contacts[Contact service]
        Leads[Lead service]
        Tasks[Task service]
    end

    subgraph Engagement[Engagement intelligence]
        Ingest[Activity ingestion]
        Dedupe[Duplicate-event check]
        Score[Intent scoring]
        Timeline[Company activity timeline]
    end

    subgraph Marketing[Marketing domain]
        Campaign[Campaign service]
        Membership[CampaignAccounts associations]
    end

    subgraph Insights[Insights and communication]
        Analytics[Analytics service]
        Notify[Notification service]
        Socket[Socket.IO delivery]
    end

    DB[(MongoDB collections)]

    Auth --> Users
    Policy --> Companies
    Policy --> Leads
    Companies --> Contacts
    Companies --> Leads
    Leads --> Tasks

    Ingest --> Dedupe
    Dedupe -->|Accepted event| Score
    Ingest --> Timeline
    Score --> Companies

    Campaign --> Membership
    Membership --> Companies

    Companies --> Analytics
    Contacts --> Analytics
    Leads --> Analytics
    Campaign --> Analytics
    Tasks --> Notify
    Leads --> Notify
    Score --> Notify
    Campaign --> Notify
    Notify --> DB
    Notify --> Socket

    Users --- DB
    Companies --- DB
    Contacts --- DB
    Leads --- DB
    Tasks --- DB
    Ingest --- DB
    Campaign --- DB
    Membership --- DB
    Analytics --- DB
```

This is a logical responsibility map, not a claim that each box must become a separately deployed service. The intended implementation is a modular Express backend.

### 16.5 Activity ingestion and intent-scoring sequence

```mermaid
sequenceDiagram
    autonumber
    participant V as Visitor
    participant W as ERP demo website
    participant R as Express activity route
    participant S as Activity service
    participant D as Duplicate-event check
    participant M as MongoDB
    participant I as Intent scoring service
    participant N as Notification service
    participant C as React workspace

    V->>W: Open page / download brochure / submit enquiry
    W->>R: POST activity event
    R->>S: Validate identity, event type and payload
    S->>D: Check whether event was already processed
    alt Duplicate event
        D-->>S: Already processed
        S-->>W: Return duplicate-safe result
    else New event
        D-->>S: Not previously processed
        S->>M: Persist activity
        S->>I: Recalculate company intent
        I->>M: Read accepted activity history
        I->>I: Apply configured weights and cap score at 100
        I->>M: Persist company score
        opt Company becomes high intent
            I->>N: Trigger high-intent notification
            N->>M: Persist notification
            N-->>C: Publish authorized Socket.IO event
        end
        S-->>W: Acknowledge recorded activity
    end
```

**Scoring values defined in the brief**

| Event | Points |
|---|---:|
| Homepage Visit | +5 |
| Product Page Visit | +10 |
| Pricing Page Visit | +20 |
| Brochure Download | +15 |
| Contact Form Submission | +30 |
| Repeated Website Visits | +10 |

Score bands: 0–39 Low Intent; 40–69 Medium Intent; 70–100 High Intent. The final score is capped at 100. The brief does not define the repeat-visit threshold/window, score decay, or scoring horizon. Those remain explicit design decisions; this diagram does not invent them.

### 16.6 Authentication and protected API sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as React workspace
    participant API as Express auth route
    participant Auth as Authentication service
    participant DB as MongoDB
    participant Guard as JWT and authorization middleware
    participant Domain as Protected domain service

    User->>UI: Submit login credentials
    UI->>API: POST /api/auth/login
    API->>Auth: Validate credentials
    Auth->>DB: Find user
    DB-->>Auth: User record and password hash
    Auth->>Auth: Compare password with bcrypt
    alt Credentials valid
        Auth-->>API: Issue JWT (policy to be finalized)
        API-->>UI: Authentication response
        UI->>API: Request protected resource with token
        API->>Guard: Verify JWT
        Guard->>Guard: Check role and record scope
        alt Authorized
            Guard->>Domain: Continue request
            Domain-->>UI: Permitted resource response
        else Not authorized
            Guard-->>UI: 403 Forbidden
        end
    else Credentials invalid
        Auth-->>UI: Authentication error
    end
```

The brief requires JWT authentication and bcrypt password hashing. Token storage, expiry, refresh, and revocation are not specified and must be selected before implementation.

### 16.7 Campaign targeting and analytics sequence

```mermaid
sequenceDiagram
    autonumber
    actor MM as Marketing Manager
    participant UI as React workspace
    participant API as Express API
    participant Campaign as Campaign service
    participant DB as MongoDB
    participant Analytics as Analytics service

    MM->>UI: Enter industry, location, minimum intent, dates
    UI->>API: Create campaign / request matching companies
    API->>Campaign: Validate criteria and permissions
    Campaign->>DB: Query matching Companies
    DB-->>Campaign: Candidate companies
    Campaign-->>UI: Candidate audience
    MM->>UI: Select target companies
    UI->>API: Save campaign-company selections
    API->>Campaign: Persist CampaignAccounts
    Campaign->>DB: Save associations
    MM->>UI: Open campaign performance
    UI->>API: Request campaign analytics
    API->>Analytics: Aggregate targeted companies, contacts,<br/>enquiries, converted leads and conversion rate
    Analytics->>DB: Read campaign, lead and activity data
    DB-->>Analytics: Persisted records
    Analytics-->>UI: Metrics and chart series
```

Campaign audience snapshot/dynamic behaviour and conversion attribution are not defined by the brief. They must be decided before campaign analytics are treated as authoritative.

### 16.8 Analytics read path

```mermaid
flowchart LR
    UI[React dashboard]
    API[GET /api/analytics/dashboard]
    Auth[JWT + role-scope checks]
    Controller[Analytics controller]
    Service[Analytics service]
    Agg[MongoDB aggregation pipelines]
    DB[(Companies / Contacts / Leads / Campaigns / Activities / Tasks)]
    DTO[Dashboard metrics and chart series]

    UI --> API --> Auth --> Controller --> Service --> Agg
    Agg <--> DB
    Agg --> DTO --> UI
```

The dashboard must use persisted database records and backend aggregation, not hardcoded frontend values. The brief requires totals, high-intent accounts, active campaigns, converted leads, conversion rate, revenue pipeline, and the specified charts. Metric formulas and missing source fields must be agreed before implementation.

### 16.9 Persistence map — collections and principal relationships

```mermaid
erDiagram
    USERS ||--o{ LEADS : assigned_to
    USERS ||--o{ TASKS : assigned_to
    USERS ||--o{ CAMPAIGNS : created_by
    USERS ||--o{ NOTIFICATIONS : receives

    COMPANIES ||--o{ CONTACTS : has
    COMPANIES ||--o{ LEADS : associated_with
    COMPANIES ||--o{ ACTIVITIES : generates
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : selected_for
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : contains
    CONTACTS ||--o{ LEADS : associated_with
    LEADS ||--o{ TASKS : follow_up

    USERS {
        ObjectId _id
        string role
        string email
    }
    COMPANIES {
        ObjectId _id
        string name
        string industry
        number intentScore
        string status
    }
    CONTACTS {
        ObjectId _id
        ObjectId companyId
        string email
        string designation
    }
    LEADS {
        ObjectId _id
        ObjectId companyId
        ObjectId contactId
        ObjectId assignedTo
        string status
    }
    ACTIVITIES {
        ObjectId _id
        ObjectId companyId
        string visitorId
        string eventType
        datetime timestamp
        string sessionId
    }
    CAMPAIGNS {
        ObjectId _id
        ObjectId createdBy
        string status
        date startDate
        date endDate
    }
    CAMPAIGN_ACCOUNTS {
        ObjectId _id
        ObjectId campaignId
        ObjectId companyId
    }
    TASKS {
        ObjectId _id
        ObjectId assignedTo
        ObjectId leadId
        ObjectId companyId
        string status
        date dueDate
    }
    NOTIFICATIONS {
        ObjectId _id
        ObjectId recipientId
        string eventType
        datetime createdAt
    }
```

The diagram shows conceptual references inferred from the documented workflows. It is not a finalized Mongoose schema. Exact field names, cardinality, optionality, and delete/archive behaviour must be settled in the ERD and schema design. In particular, activity may be associated with a company or visitor identity as allowed by the brief.

## 17. Deep-down request and data-flow walkthrough

### 17.1 Workspace read request (example: company listing)

1. A signed-in user opens the Companies page.
2. React calls the companies list endpoint with search, filters, sort, and pagination parameters.
3. Express authenticates the JWT.
4. Authorization determines which company records the user's role and record scope permit.
5. Validation checks query values and allowed sort/filter fields.
6. The controller delegates to the company service.
7. The service builds a scoped Mongoose query and applies server-side pagination.
8. MongoDB returns the page of matching company records and the required count/metadata.
9. The API returns a consistent JSON response.
10. React renders the table, pagination, and empty/loading/error states.

### 17.2 Write request (example: lead assignment)

1. A Sales Manager submits a lead assignment from React.
2. The protected API authenticates the manager and verifies the manager's authority over the target team/lead.
3. Validation checks lead ID, assignee ID, and request fields.
4. The lead service verifies referenced records and applies assignment rules.
5. Mongoose persists the updated assignment.
6. The notification service creates a notification for the assignee.
7. Socket.IO sends the event to the authorized recipient.
8. The assignee's workspace refreshes the lead/task view; notification history remains available through REST.

The exact team-boundary policy and notification recipient rules are not specified and must be defined.

### 17.3 Activity write and score consistency

The activity and score form one business workflow. A duplicate event must not add points twice. The implementation must also handle a failure between activity persistence and score update. The project brief requires duplicate-event prevention but does not prescribe a transaction, event ID, or recovery design. Select either a transaction-compatible approach or a recoverable score-recomputation strategy based on the MongoDB deployment and document the choice.

### 17.4 Real-time notification lifecycle

1. A domain event occurs (for example, a new lead assignment).
2. Backend determines the recipient according to the agreed policy.
3. Notification is persisted in MongoDB.
4. Socket.IO publishes a live event to the authenticated recipient.
5. React updates the notification UI.
6. On disconnect/reconnect, React fetches notification history through REST to recover events missed while offline.

Socket.IO is a delivery channel, not the source of truth for notification history.

### 17.5 Analytics lifecycle

1. A user requests dashboard data.
2. Authentication and authorization establish the user's reporting scope.
3. Analytics service executes aggregation pipelines against the persisted domain collections.
4. Aggregations compute requested metrics and chart series using approved metric definitions.
5. API returns structured data.
6. React renders charts and cards.
7. After business records change, subsequent dashboard requests reflect the persisted updates.

### 17.6 Explicitly out of scope for the baseline

The source brief does not require a microservices architecture, Kafka/RabbitMQ, Redis, a separate API gateway, a third-party enrichment provider, commercial anonymous visitor identification, or mandatory AI/LLM runtime. AI account summaries, AI sales assistant, natural-language search, advanced intent scoring, and AI campaign generation are optional extensions only. Do not add these as baseline dependencies without a separate decision.

