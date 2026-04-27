# SmartVCS — System Architecture

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     DATA SOURCES                            │
│  Paper Surveys  │  Field Reports  │  NGO Partners  │  Manual │
└────────┬────────┴────────┬────────┴───────┬────────┴────┬────┘
         │                 │                │             │
         └─────────────────▼────────────────┘             │
                    POST /api/surveys                      │
                           │                    POST /api/needs
                           ▼                              │
              ┌─────────────────────┐                     │
              │  surveyService.js   │                     │
              │  NLP Classification │                     │
              │  - Category detect  │                     │
              │  - Urgency detect   │                     │
              │  - Entity extract   │                     │
              └──────────┬──────────┘                     │
                         │                                │
                         ▼                                ▼
              ┌─────────────────────────────────────────────┐
              │              Need Collection (MongoDB)       │
              │  title | category | urgency | location |    │
              │  affectedCount | volunteersRequired | status │
              └──────────────────────┬──────────────────────┘
                                     │
              ┌──────────────────────▼──────────────────────┐
              │           matchingService.js                 │
              │                                              │
              │  For each open need:                         │
              │  1. Find active volunteers in same city      │
              │  2. Score by skill match (40%)               │
              │  3. Score by location distance (25%)         │
              │  4. Score by availability (20%)              │
              │  5. Score by reliability history (15%)       │
              │  6. Rank and return top N matches            │
              └──────────────────────┬──────────────────────┘
                                     │
              ┌──────────────────────▼──────────────────────┐
              │           Match Collection (MongoDB)         │
              │  volunteer | need | matchScore | status     │
              │  scoreBreakdown | feedback | timestamps     │
              └──────────────────────┬──────────────────────┘
                                     │
                         ┌───────────▼────────────┐
                         │   Socket.IO Events      │
                         │  critical:need          │
                         │  match:suggested        │
                         │  dashboard:update       │
                         └───────────┬────────────┘
                                     │
              ┌──────────────────────▼──────────────────────┐
              │              React Frontend                  │
              │                                              │
              │  Dashboard  │  Needs  │  Volunteers          │
              │  Matching   │  Surveys │  Reports            │
              └─────────────────────────────────────────────┘
```

## Database Schema Relationships

```
Volunteer ─────────────────────┐
   │                           │
   │ (currentTask)             │
   ▼                           ▼
 Need ◄────────────── Match ◄──┘
   ▲                   │
   │ (extractedNeeds)  │ (volunteer + need refs)
   │                   │
Survey ────────────────┘
```

## Matching Algorithm Detail

```
matchScore = (skillMatch × 0.40)
           + (locationScore × 0.25)
           + (availabilityScore × 0.20)
           + (experienceScore × 0.15)

skillMatch:
  - base = (matched skills / required skills) × 100
  - +10 for expert proficiency per matched skill
  - +5 for intermediate proficiency

locationScore:
  - different city → 10
  - same city, no coordinates → 60
  - within maxTravelKm → 60–100 (linear)
  - beyond maxTravelKm → 0–50 (decaying)

availabilityScore:
  - volunteer inactive → 0
  - no deadline on need → 70 (default)
  - available on required day → 100
  - not available → 40

experienceScore:
  - reliabilityScore × 0.8 + (hoursContributed/10, max 20)
```

## Cron Jobs

| Schedule | Job | Purpose |
|----------|-----|---------|
| Every 30 min | autoMatchUrgentNeeds | Suggest volunteers for critical/high needs |
| Every hour | processPendingSurveys | Extract needs from unprocessed surveys |
