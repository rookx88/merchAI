# Advanced Smart Merchandiser Demo

Offline retail decision engine to recommend:
- what SKUs to pull from backroom
- where to place them on floor zones
- why each recommendation was made
- projected outcomes across strategy scenarios

## Tech Stack

- Next.js (App Router) + TypeScript
- Prisma + SQLite
- Tailwind CSS

## Quick Start

```bash
npm install
npm run seed
npm run dev
```

Open `http://localhost:3000`.

## Decision-Ops Integration (Full Cutover)

`merchAI` now uses `decision-ops` (`retail-intel`) as the primary compute/simulate engine over HTTP.

- Decision engine API source: `decision-ops/api/prioritize-floor`
- Workflow, approvals, alerts, replan UI, and persistence remain in `merchAI`
- Local optimizer paths are deprecated for compute/simulate requests

### Run both services locally

From repo root:

```bash
npm install
npm --prefix decision-ops install
npm run seed
npm run dev:all
```

Or run them separately:

```bash
# Terminal 1
npm run dev:decision-ops

# Terminal 2
npm run dev
```

### Integration config

Copy `env.decision-ops.example` values into your local env setup:

- `DECISION_OPS_BASE_URL` (default `http://localhost:4000`)
- `DECISION_OPS_TIMEOUT_MS` (default `15000`)

## Demo Data

`npm run seed` loads:
- 5 floor zones and zone merchandising rules
- 36 SKUs across 6 categories
- inventory position, velocity (7d/28d), margin, markdown risk
- 3 scoring presets: `Balanced`, `Profit Max`, `Brand Max`

## Required Screens

- `Store Overview` at `/`
- `Backroom → Pull Recommendations` at `/pull-recommendations`
- `Placement Plan` at `/placement-plan`
- `Staffing Timeline` at `/staffing`
- `Scenario Simulator` at `/scenarios`
- `Recommendation Details` at `/recommendation/[id]`
- `Execution Feedback` at `/feedback`

## API Endpoints

- `POST /api/v1/ingest`
- `POST /api/v1/recommendations/compute`
- `GET /api/v1/recommendations/[runId]/export`
- `POST /api/v1/recommendations/[runId]/submit-review`
- `POST /api/v1/recommendations/[runId]/approve`
- `POST /api/v1/recommendations/[runId]/publish`
- `POST /api/v1/recommendations/replan`
- `GET /api/v1/staffing/[runId]`
- `POST /api/v1/scenarios/simulate`
- `POST /api/v1/feedback/execution`
- `GET/POST /api/v1/alerts`
- `PATCH /api/v1/alerts/[id]/resolve`
- `POST /api/v1/plan/validate-edits`
- `POST /api/v1/summary/generate`
- `POST /api/v1/backtesting/compare`
- `POST /api/v1/vision/estimate-space` (future visual recognition hook stub)

Compute preset mapping to decision-ops modes:

- `Balanced` -> `balanced`
- `Profit Max` -> `margin`
- `Brand Max` -> `availability`

All route handlers support mock RBAC via request headers:
- `x-user-role: Associate|Manager|Admin`
- `x-user-id: <optional existing user id>`

## MerchScore + Optimization

- MerchScore combines:
  - sell-through probability
  - profitability (margin/contribution with markdown penalty)
  - brand alignment (campaign + standards)
  - inventory pressure
- Placement uses greedy constrained allocation with:
  - zone capacity checks
  - category/price/campaign eligibility
  - variety seeding
  - cannibalization and saturation penalties
- Scenario simulator reruns optimization for `Balanced`, `Profit Max`, `Brand Max` and projects 7-day KPIs.

## Useful Commands

```bash
npm run db:push
npm run db:seed
npm run test:engine
npm run lint
```

## Notes

- This is a deterministic demo engine designed for offline execution.
- Feedback captured in `ExecutionFeedback` is stored for future model calibration workflows.
- If `decision-ops` is unreachable, compute/simulate endpoints return an integration error with endpoint details.
