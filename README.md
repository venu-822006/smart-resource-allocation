# SmartVCS — Smart Resource Allocation & Volunteer Coordination System
# SmartVCS

SmartVCS is a full-stack volunteer coordination platform for capturing community needs, ranking the best responders, and tracking delivery impact from one operational workspace.

A full-stack, data-driven platform that aggregates scattered community needs from field surveys and reports, prioritizes them by urgency, and intelligently matches available volunteers using a multi-factor AI algorithm.
## What's new in this upgrade

---
- Blue command-center theme across the shared shell and main pages
- Advanced dashboard with live demand, hotspots, skill-gap, and assignment workspace
- Real incident operations board with filters, summaries, and create-incident modal
- Improved volunteer readiness page with richer profile cards and faster status controls
- Matching flow wired to live API endpoints instead of placeholder deploy logic
- Survey intake page upgraded from mock UI to real submission and processing queue
- Backend compatibility cleanup for need status updates, analytics, matching, and survey processing

## 🗂 Folder Structure
## Project structure

```
```text
smartvcs/
├── backend/                        # Node.js + Express API server
│   ├── config/
│   │   ├── database.js             # MongoDB connection
│   │   └── constants.js            # Urgency levels, skill categories, matching weights
│   ├── controllers/
│   │   ├── authController.js       # Register, login, JWT auth
│   │   ├── analyticsController.js  # Dashboard, hotspots, skill gap, trends
│   │   ├── matchingController.js   # Volunteer-need matching, auto-assign
│   │   ├── needsController.js      # CRUD for community needs
│   │   ├── reportController.js     # Impact, performance, unresolved reports
│   │   ├── surveyController.js     # Field survey submission + processing
│   │   └── volunteerController.js  # Volunteer profiles, availability, history
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT protect + role restriction
│   │   └── errorHandler.js        # Global error handler
│   ├── models/
│   │   ├── Match.js                # Volunteer ↔ Need assignment record
│   │   ├── Need.js                 # Community need with urgency scoring
│   │   ├── Survey.js               # Field survey + extracted needs
│   │   └── Volunteer.js            # Volunteer profile with skills & performance
│   ├── routes/
│   │   ├── analyticsRoutes.js
│   │   ├── authRoutes.js
│   │   ├── matchingRoutes.js
│   │   ├── needsRoutes.js
│   │   ├── reportRoutes.js
│   │   ├── surveyRoutes.js
│   │   └── volunteerRoutes.js
│   ├── services/
│   │   ├── analyticsService.js     # Aggregation queries for insights
│   │   ├── matchingService.js      # Core AI matching algorithm
│   │   ├── socketService.js        # Real-time Socket.IO notifications
│   │   └── surveyService.js        # NLP-based survey processing engine
│   ├── utils/
│   │   ├── helpers.js              # Haversine distance, pagination, slugify
│   │   ├── logger.js               # Winston logger
│   │   └── scheduler.js            # Cron jobs (auto-match, survey processing)
│   └── server.js                   # Express app entry point
│
├── frontend/                       # React 18 single-page application
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── dashboard/
│       │   │   └── DashboardCharts.js  # Stats cards + Chart.js visualizations
│       │   ├── needs/
│       │   │   ├── NeedForm.js         # Create/edit need form
│       │   │   └── NeedsList.js        # Filterable needs table
│       │   ├── reports/
│       │   │   └── SurveyList.js       # Survey submission + batch processing
│       │   ├── shared/
│       │   │   ├── Layout.js           # Sidebar navigation + real-time alerts
│       │   │   ├── Layout.css
│       │   │   └── UIComponents.js     # StatCard, Badge, Modal, Pagination, etc.
│       │   └── volunteers/
│       │       ├── MatchingPanel.js    # AI match results with score breakdown
│       │       └── VolunteersList.js   # Volunteer grid with performance metrics
│       ├── hooks/
│       │   └── index.js               # useSocket, useDebounce, useFetch, usePagination
│       ├── pages/
│       │   ├── DashboardPage.js
│       │   ├── LoginPage.js
│       │   ├── MatchingPage.js
│       │   ├── NeedsPage.js
│       │   ├── ReportsPage.js
│       │   ├── SurveysPage.js
│       │   └── VolunteersPage.js
│       ├── services/
│       │   ├── apiService.js          # Axios client + all API calls
│       │   └── socketService.js       # Socket.IO client connection
│       ├── store/
│       │   └── index.js               # Zustand global state (auth, needs, analytics)
│       ├── styles/
│       │   └── global.css             # Design system: variables, typography, utilities
│       ├── App.js                     # Router + protected routes
│       └── utils/
│
├── data/
│   ├── raw/            # Original paper survey uploads / scanned PDFs
│   ├── processed/      # Structured data after processing
│   └── exports/        # Logs, generated reports
│
├── docs/               # Architecture docs, API reference
├── scripts/
│   └── seedData.js     # Populate DB with realistic sample data
├── tests/
│   ├── unit/
│   │   ├── matchingService.test.js    # Matching algorithm unit tests
│   │   └── surveyService.test.js      # NLP classification unit tests
│   └── integration/
│       └── api.test.js                # End-to-end API integration tests
│
├── .env.example        # Environment variable template
├── .gitignore
├── backend/         # Express + MongoDB API
├── frontend/        # React application
├── scripts/         # Seed helpers
├── tests/           # Test assets
├── .env.example
├── jest.config.json
└── package.json
```

---
## Quick start

## 🧠 Core Architecture
### 1. Install dependencies

### 1. Data Ingestion Pipeline
```bash
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```
Paper Surveys / Field Reports
        ↓
POST /api/surveys  (submit raw observations)
        ↓
surveyService.js  (NLP keyword classification)
        ↓
Auto-extract → Need records (category + urgency assigned)
        ↓
Real-time alert if critical needs detected
```

### 2. AI Matching Algorithm
The matching engine in `matchingService.js` scores every available volunteer against a need using a weighted formula:

| Factor | Weight | Description |
|--------|--------|-------------|
| Skill Match | 40% | Category overlap + proficiency bonus |
| Location Proximity | 25% | Haversine distance vs. max travel range |
| Availability | 20% | Day-of-week schedule match |
| Past Experience | 15% | Reliability score + hours contributed |

**Final Score** = Σ (factor × weight), scaled 0–100. Only volunteers scoring > 30 are shown.

### 3. Real-Time Notifications (Socket.IO)
- **critical:need** → broadcasts to all coordinators in a city when a critical need is logged
- **match:suggested** → notifies individual volunteer of new assignment
- **dashboard:update** → pushes live stats to coordinator dashboards

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB 6+ (local or Atlas)

### Setup
### 2. Configure environment

```bash
# 1. Install root dependencies
npm install
cp .env.example .env
```

# 2. Install frontend dependencies  
cd frontend && npm install && cd ..
Update `.env` with your MongoDB connection string and JWT secret.

# 3. Configure environment
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
### 3. Seed sample data

# 4. Seed the database with sample data
```bash
npm run seed

# 5. Start both servers
npm run dev
```

App runs at: **http://localhost:3000**  
API runs at: **http://localhost:5000**
### 4. Run the app

### Default Credentials (after seed)
| Role | Email | Password |
|------|-------|----------|
| Coordinator | coordinator@smartvcs.org | password123 |
| Volunteer | volunteer1@test.com | password123 |
Use two terminals:

---
```bash
npm run dev:backend
```

## 📡 API Reference
```bash
npm run dev:frontend
```

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/login | Login | — |
| POST | /api/auth/register | Register | — |
| GET | /api/needs | List needs (filterable) | ✓ |
| POST | /api/needs | Report new need | ✓ |
| GET | /api/matching/need/:id | Top volunteer matches for a need | ✓ |
| POST | /api/matching/assign | Assign volunteer to need | Coordinator |
| POST | /api/matching/auto | Auto-match all urgent needs | Coordinator |
| GET | /api/analytics/dashboard | Full dashboard data | ✓ |
| GET | /api/analytics/hotspots | High-need geographic areas | ✓ |
| GET | /api/analytics/skill-gap | Skill demand vs. supply | ✓ |
| POST | /api/surveys | Submit field survey | ✓ |
| POST | /api/surveys/:id/process | Extract needs from survey | Coordinator |
| GET | /api/reports/impact | Impact summary report | Coordinator |
| GET | /api/reports/unresolved | Long-unresolved needs | Coordinator |

---

## 🧪 Testing
Frontend: `http://localhost:3000`  
Backend: `http://localhost:5000`

```bash
# All tests
npm test
## Default sample credentials

# Unit tests only
npm run test:unit
- Coordinator: `coordinator@smartvcs.org` / `password123`
- Volunteer: `volunteer1@test.com` / `password123`

# Integration tests (requires MongoDB running)
npm run test:integration
```
## Key routes

---
- `POST /api/auth/login`
- `GET /api/analytics/dashboard`
- `GET /api/needs`
- `PATCH /api/needs/:id/status`
- `GET /api/volunteers`
- `GET /api/matching/need/:needId`
- `POST /api/matching/assign`
- `GET /api/surveys`
- `POST /api/surveys`
- `POST /api/surveys/process-all`

## 🎯 Key Features
## Notes

1. **Scattered Data Aggregation** — Paper surveys, field reports, NGO data all flow into one normalized pipeline
2. **AI-Powered Prioritization** — Dynamic urgency scoring incorporating affected count, coverage ratio, and time elapsed
3. **Smart Volunteer Matching** — Multi-factor algorithm with geographic, skill, and behavioral signals
4. **Real-Time Coordination** — Socket.IO pushes live alerts for critical needs without page refresh
5. **Hotspot Detection** — Identifies geographic clusters of high-need areas for resource planning
6. **Skill Gap Analysis** — Surfaces which volunteer skills are in shortage vs. community demand
7. **Impact Reporting** — Quantifies people helped, volunteer hours, and task completion rates
- The upgraded UI assumes the backend is running and reachable through the frontend proxy or `REACT_APP_API_URL`.
- Google Sign-In stays optional and requires valid Google credentials plus the supporting backend dependency setup.