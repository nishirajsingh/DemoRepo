# MarketPulse

**Build. Analyze. Prioritize. Convert.**

MarketPulse is an educational B2B sales and marketing intelligence platform concept built around the MERN stack. It is designed to help a business organize target companies, contacts, and sales leads; record website engagement; calculate buying-intent scores; prioritize accounts; manage marketing campaigns and follow-ups; and review performance through analytics.

The project specification uses a fictional jewellery ERP vendor as its example business and takes inspiration from account-based marketing (ABM) and go-to-market (GTM) workflows. MarketPulse is an educational implementation of these concepts, not a replica of a complete commercial platform.

> **Repository status:** This repository currently contains project documentation and architecture/implementation plans. The application source code, runnable scripts, database schemas, automated tests, and deployment configuration have not yet been added. Diagrams and folder layouts describe the proposed target design, not verified running components.

## Contents

- [Project goals](#project-goals)
- [Core modules](#core-modules)
- [High-level architecture](#high-level-architecture)
- [End-to-end business flow](#end-to-end-business-flow)
- [User roles](#user-roles)
- [Technology stack](#technology-stack)
- [Data model overview](#data-model-overview)
- [API surface in the project brief](#api-surface-in-the-project-brief)
- [Documentation](#documentation)
- [Planned repository layout](#planned-repository-layout)
- [Implementation roadmap](#implementation-roadmap)
- [Security and engineering requirements](#security-and-engineering-requirements)
- [Current status and contribution workflow](#current-status-and-contribution-workflow)

## Project goals

MarketPulse is intended to address common B2B sales and marketing problems:

- Potential customer company information is scattered.
- Teams cannot easily see which companies are showing product interest.
- Sales representatives need a way to prioritize leads and follow-ups.
- Marketing managers need to select companies that match campaign criteria.
- Managers need a centralized view of sales and marketing performance.

The platform brings account records, contact and lead management, website activity, intent scoring, campaigns, tasks, notifications, and analytics into one workflow.

## Core modules

| Module | Intended capability |
|---|---|
| Authentication and user management | Registration, login, logout, bcrypt password hashing, JWT authentication, protected routes/APIs, role-based authorization, profile and password management |
| Company and account management | Create, view, update, delete/archive, search, filter, sort, and paginate company records |
| Contact management | Maintain contacts and associate multiple contacts with a company |
| Lead management | Associate leads with companies/contacts, assign representatives, update stages, record notes, and schedule follow-ups |
| Website activity tracking | Capture activity from a separate fictional ERP demonstration website |
| Buying-intent scoring | Calculate backend scores from accepted activity events, cap at 100, and classify intent |
| Campaign management | Define audience criteria, select companies, manage campaign status, and report outcomes |
| Analytics dashboard | Display persisted company, contact, lead, intent, campaign, conversion, and pipeline metrics |
| Tasks and notifications | Manage follow-ups and deliver persisted notifications with Socket.IO live updates |

### Intent scoring defined in the project specification

| Activity | Points |
|---|---:|
| Homepage Visit | +5 |
| Product Page Visit | +10 |
| Pricing Page Visit | +20 |
| Brochure Download | +15 |
| Contact Form Submission | +30 |
| Repeated Website Visits | +10 |

Intent classification:
- **0–39:** Low Intent
- **40–69:** Medium Intent
- **70–100:** High Intent

The final score is capped at 100. The source specification does not define the repeated-visit threshold/frequency or score decay/time horizon; those are open design decisions, not silently assumed rules.

## High-level architecture

The target design is a **modular MERN application** with a separate demonstration website that submits visitor events to the backend.

```mermaid
flowchart TB
    subgraph Actors[Users and visitors]
        Admin[Admin]
        SM[Sales Manager]
        SR[Sales Representative]
        MM[Marketing Manager]
        Visitor[Demo-site visitor]
    end

    subgraph Clients[Presentation layer]
        React[React workspace<br/>React Router and reusable UI]
        Demo[Fictional ERP demonstration website]
    end

    subgraph Backend[Application layer]
        API[Node.js + Express REST API]
        Security[JWT authentication<br/>RBAC and validation]
        Services[Domain services<br/>Companies, Contacts, Leads,<br/>Activities, Scoring, Campaigns,<br/>Tasks, Notifications, Analytics]
        Socket[Socket.IO]
    end

    Mongo[(MongoDB<br/>Mongoose models)]

    Admin --> React
    SM --> React
    SR --> React
    MM --> React
    Visitor --> Demo

    React -->|HTTPS JSON REST| API
    Demo -->|Activity and enquiry events| API
    API --> Security --> Services
    Services <--> Mongo
    Services -->|Persist, then publish| Socket
    Socket -->|Authorized live notifications| React
```

### Main data paths

1. **Workspace path:** Internal user → React → Express REST API → authentication/authorization → domain service → MongoDB → JSON response.
2. **Engagement path:** Visitor → demonstration website → activity endpoint → validation/deduplication → activity persistence → intent recalculation → company score.
3. **Notification path:** Business event → notification persistence → Socket.IO live delivery → React; REST retrieves notification history after reconnect.
4. **Analytics path:** React dashboard → analytics API → MongoDB aggregation pipelines → metrics/chart series → React visualizations.

For the full component, sequence, persistence, and request-flow diagrams, see [ARCHITECTURE.md](./ARCHITECTURE.md).

## End-to-end business flow

1. An administrator creates user accounts and adds potential customer companies.
2. Contacts are associated with companies.
3. Sales representatives manage assigned leads and record interactions.
4. The separate demonstration ERP website records visitor activities.
5. The backend validates and stores activities and calculates buying-intent scores.
6. High-intent companies are identified and prioritized.
7. Marketing managers create campaigns and select relevant target companies.
8. Sales representatives receive notifications and manage follow-up tasks.
9. Managers monitor performance through analytics dashboards.

## User roles

| Role | Responsibilities described in the specification |
|---|---|
| Admin | Manage users and roles, view companies/leads/campaigns, access application-wide analytics, manage system settings |
| Sales Manager | View accounts, manage representatives, assign companies/leads, monitor conversion and sales performance |
| Sales Representative | View assigned accounts, manage assigned leads, update lead status, record notes/interactions, manage follow-up tasks |
| Marketing Manager | Create campaigns, define audiences, select target companies, monitor campaign performance and marketing analytics |

The backend must enforce permissions. A role-aware frontend alone is not an authorization control. Record-level access rules and some endpoint permissions still need to be finalized during implementation.

## Technology stack

The project specification requires the primary application architecture to remain MERN.

| Layer | Specified technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3, Tailwind CSS or Bootstrap |
| Routing and API | React Router, Axios or Fetch API |
| Charts | Recharts or Chart.js |
| Backend | Node.js, Express.js, REST APIs |
| Authentication | JWT, bcrypt |
| Data access | Mongoose |
| Database | MongoDB Atlas or local MongoDB |
| Real-time notifications | Socket.IO |
| File uploads | Multer where applicable |
| Development tools | Git, GitHub, Postman |

No hosting provider, CI/CD system, message broker, microservice platform, or mandatory AI provider is specified in the source brief.

## Data model overview

The project specification names these collections:

| Collection | Purpose |
|---|---|
| Users | Internal user accounts, credentials, and roles |
| Companies | Target business accounts and intent score |
| Contacts | People associated with companies |
| Leads | Sales opportunities associated with companies/contacts and assigned representatives |
| Activities | Website visitor events and engagement history |
| Campaigns | Marketing campaign criteria, dates, status, and creator |
| CampaignAccounts | Company associations for campaigns |
| Tasks | Assigned follow-up work associated with companies or leads |
| Notifications | Events delivered to internal users |

The relationships and fields are described conceptually in [ARCHITECTURE.md](./ARCHITECTURE.md). The final ER diagram and Mongoose schemas must be agreed before implementation; this README does not claim that database models already exist.

## API surface in the project brief

The specification lists the following initial endpoints. This is a requirements reference, not a statement that these routes are implemented or deployed.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/users` | Get users |
| GET | `/api/companies` | Get companies |
| POST | `/api/companies` | Create company |
| GET | `/api/companies/:id` | Get company details |
| PUT | `/api/companies/:id` | Update company |
| DELETE | `/api/companies/:id` | Delete company |
| GET | `/api/contacts` | Get contacts |
| POST | `/api/contacts` | Create contact |
| GET | `/api/leads` | Get leads |
| POST | `/api/leads` | Create lead |
| PUT | `/api/leads/:id` | Update lead |
| GET | `/api/activities` | Get activities |
| POST | `/api/activities` | Record activity |
| GET | `/api/campaigns` | Get campaigns |
| POST | `/api/campaigns` | Create campaign |
| GET | `/api/tasks` | Get tasks |
| POST | `/api/tasks` | Create task |
| GET | `/api/notifications` | Get notifications |
| GET | `/api/analytics/dashboard` | Get dashboard analytics |

The specification permits additional endpoints as needed. Exact request/response contracts should be documented before frontend integration.

## Documentation

| Document | Description |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System context, architecture layers, detailed Mermaid diagrams, domain components, data flows, security, deployment view, and open decisions |
| [IMPLEMENTATION.md](./IMPLEMENTATION.md) | Milestone-based build plan, end-to-end implementation steps, acceptance checks, testing, deployment, risks, and definition of done |
| [PROJECT DOCUMENTATION.docx](./PROJECT%20DOCUMENTATION.docx) | Original project specification (add the source document to the repository if distribution is intended) |

## Planned repository layout

The following is a proposed layout from the architecture plan. It is not the current repository tree.

```text
MarketPulse/
├── frontend/
│   └── src/
│       ├── app/
│       ├── components/
│       ├── features/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── companies/
│       │   ├── contacts/
│       │   ├── leads/
│       │   ├── campaigns/
│       │   ├── tasks/
│       │   ├── notifications/
│       │   ├── users/
│       │   └── profile/
│       ├── services/
│       ├── hooks/
│       ├── context/
│       └── utils/
├── backend/
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   └── server.js
├── demo-website/
├── docs/
│   ├── ARCHITECTURE.md
│   └── IMPLEMENTATION.md
├── .env.example
└── README.md
```

## Implementation roadmap

The project specification defines seven development milestones:

1. **Requirement analysis and UI planning:** workflows, wireframes, database design, ER diagram.
2. **Frontend development:** React setup, navigation, layouts, dashboard UI, company pages, reusable forms/components.
3. **Backend development:** Express server, MongoDB connection, Mongoose schemas, REST APIs, CRUD.
4. **Authentication and authorization:** registration/login, JWT, password hashing, protected routes, role-based access.
5. **Core business functionality:** contacts, leads, activity tracking, intent scoring, campaign management.
6. **Advanced functionality:** analytics dashboard, tasks, notifications, Socket.IO.
7. **Testing and deployment:** API/frontend testing, bug fixing, GitHub repository, deployment, final demonstration.

See [IMPLEMENTATION.md](./IMPLEMENTATION.md) for detailed workflows, acceptance checks, and sequencing.

## Security and engineering requirements

The source specification requires:
- Password hashing; never store plaintext passwords.
- Protected private APIs and backend authentication checks.
- Backend input validation and role-based authorization.
- No sensitive data in API responses.
- Secrets in environment variables; never commit credentials.
- MongoDB ObjectId validation and missing-record handling.
- Prevention of unauthorized data modification.
- Centralized error handling and meaningful HTTP status codes.
- Server-side pagination and optimized frequent database queries.
- Responsive layouts, loading states, and useful error messages.
- Dashboard metrics derived from database records, not hardcoded frontend values.

Additional architecture recommendations and unresolved security decisions are documented separately in [ARCHITECTURE.md](./ARCHITECTURE.md).

## Current status and contribution workflow

### Current status

- [x] Project specification reviewed.
- [x] Target architecture documented.
- [x] Detailed architecture diagrams and data-flow walkthrough documented.
- [x] Implementation roadmap documented.
- [ ] Frontend source implementation.
- [ ] Backend source implementation.
- [ ] MongoDB schemas and indexes.
- [ ] API and integration tests.
- [ ] Deployed application and demo.

### Local setup

There is no runnable application source or package manifest in the repository yet, so installation and start commands are not available at this documentation stage. Once frontend/backend code and package scripts are committed, this section should be updated with verified commands and environment variables.

### Contribution workflow

1. Create a feature branch.
2. Implement one module or workflow at a time.
3. Keep business rules in backend services.
4. Test APIs independently with Postman before integrating React.
5. Add/update tests and documentation with each feature.
6. Do not commit passwords, API keys, database credentials, or other secrets.
7. Open a pull request describing the change and its verification.

---

*MarketPulse is intended to demonstrate a complete B2B sales intelligence workflow—not merely a collection of UI screens.*
