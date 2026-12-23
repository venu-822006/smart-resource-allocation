# SmartVCS: Smart Resource Allocation & Volunteer Coordination

> Collects community needs from field surveys and reports, ranks them by urgency, and matches the best-suited volunteers in real time.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio)

## Features

- **Data aggregation**: paper surveys, field reports and NGO data flow into one normalised pipeline
- **Urgency scoring** based on people affected, coverage ratio and elapsed time
- **Smart volunteer matching** using geography (Haversine distance), skills and past performance
- **Real-time alerts** for critical needs via Socket.IO
- **Hotspot detection** and **skill-gap analysis** (demand vs. volunteer supply)
- **Impact reports**: people helped, volunteer hours, completion rates
- Command-centre dashboard with incident board, volunteer readiness and survey intake queue

## Architecture

```mermaid
flowchart LR
    S[Surveys / reports] --> SP[Survey processing]
    SP --> N[(MongoDB: needs)]
    N --> M[Matching service]
    V[(Volunteers)] --> M
    M --> A[Assignments]
    A --> WS[Socket.IO alerts]
    N --> AN[Analytics: hotspots, skill gap]
    FE[React dashboard] <-->|REST + WebSocket| BE[Express API]
    BE --- N
    BE --- V
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for details.

## Project structure

```
smart-resource-allocation/
├── backend/
│   ├── config/            # database, constants (urgency levels, matching weights)
│   ├── controllers/       # auth, needs, volunteers, matching, surveys, analytics, reports
│   ├── middleware/        # JWT auth, error handler
│   ├── models/            # Need, Volunteer, Match, Survey
│   ├── routes/
│   ├── services/          # matching, survey (NLP), analytics, socket
│   ├── utils/             # helpers, logger, cron scheduler
│   └── server.js
├── frontend/              # React 18 SPA (components, pages, hooks, Zustand store)
├── data/                  # raw / processed / exports
├── scripts/seedData.js
├── tests/                 # unit + integration (Jest)
└── docs/
```

## Getting started

**Prerequisites:** Node.js 18+, MongoDB running locally or a connection string.

```bash
git clone https://github.com/venu-822006/smart-resource-allocation.git
cd smart-resource-allocation

npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

cp .env.example .env              # set MONGODB_URI and JWT_SECRET
npm run seed                      # load sample data
```

Run the two servers in separate terminals:

```bash
npm run dev:backend               # API       http://localhost:5000
npm run dev:frontend              # frontend  http://localhost:3000
```

The frontend reaches the API through its proxy or `REACT_APP_API_URL`.

**Sample logins after seeding**

| Role | Email | Password |
|---|---|---|
| Coordinator | coordinator@smartvcs.org | password123 |
| Volunteer | volunteer1@test.com | password123 |

## API

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Sign up / sign in | Public |
| GET | `/api/needs` | List needs (filterable) | Auth |
| POST | `/api/needs` | Report a need | Auth |
| PATCH | `/api/needs/:id/status` | Update need status | Auth |
| GET | `/api/volunteers` | List volunteers | Auth |
| GET | `/api/matching/need/:id` | Top volunteer matches for a need | Auth |
| POST | `/api/matching/assign` | Assign volunteer to need | Coordinator |
| POST | `/api/matching/auto` | Auto-match all urgent needs | Coordinator |
| GET | `/api/analytics/dashboard` | Dashboard data | Auth |
| GET | `/api/analytics/hotspots` | High-need areas | Auth |
| GET | `/api/analytics/skill-gap` | Skill demand vs. supply | Auth |
| GET / POST | `/api/surveys` | List / submit field surveys | Auth |
| POST | `/api/surveys/:id/process` | Extract needs from a survey | Coordinator |
| POST | `/api/surveys/process-all` | Process all pending surveys | Coordinator |
| GET | `/api/reports/impact` | Impact summary | Coordinator |
| GET | `/api/reports/unresolved` | Long-unresolved needs | Coordinator |

## Testing

Unit and integration tests live in `tests/` (Jest config: `jest.config.json`). Integration tests need MongoDB running.

> Change the seeded `password123` credentials before any real deployment.
