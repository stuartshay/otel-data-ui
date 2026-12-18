# otel-data-ui

[![Lint](https://github.com/stuartshay/otel-data-ui/actions/workflows/lint.yml/badge.svg)](https://github.com/stuartshay/otel-data-ui/actions/workflows/lint.yml)
[![Docker](https://github.com/stuartshay/otel-data-ui/actions/workflows/docker.yml/badge.svg)](https://github.com/stuartshay/otel-data-ui/actions/workflows/docker.yml)
[![Docker Hub](https://img.shields.io/badge/Docker%20Hub-stuartshay%2Fotel--data--ui-blue?logo=docker)](https://hub.docker.com/repository/docker/stuartshay/otel-data-ui)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Renovate](https://img.shields.io/badge/renovate-enabled-brightgreen.svg?logo=renovatebot)](https://developer.mend.io/github/stuartshay/otel-data-ui)

React frontend consuming the [otel-data-gateway](https://github.com/stuartshay/otel-data-gateway)
GraphQL BFF for location and activity data visualization.

## Architecture

```mermaid
%%{init: {"theme": "neutral", "flowchart": {"curve": "linear"}}}%%
flowchart LR
    browser["Browser"] --> ui["otel-data-ui<br/>(React + Vite)"]
    ui -->|GraphQL| gateway["otel-data-gateway<br/>(Apollo BFF)"]
    gateway -->|REST| api["otel-data-api<br/>(FastAPI)"]
    api --> pool["PgBouncer<br/>:6432"]
    pool --> db["PostgreSQL<br/>+ PostGIS"]
    ui -.->|PKCE| cognito["AWS Cognito"]
```

## Features

- **GraphQL data layer** via Apollo Client — paginated queries, caching
- **Interactive maps** with Leaflet (OwnTracks + Garmin tracks)
- **Activity charts** with Recharts (elevation, speed, heart rate, temperature)
- **Garmin segments** — saved route comparison with per-effort leaderboards
- **Lap comparison** — side-by-side lap metrics across activities
- **Geocoding tools** — reverse-geocode GPS points, coverage/backfill triggers
- **AWS Cognito authentication** — PKCE flow via oidc-client-ts
- **Runtime environment config** — container-friendly env injection at startup
- **New Relic browser agent** — Real User Monitoring (RUM)
- **Playwright E2E tests** — end-to-end testing against deployed services
- **shadcn/ui components** — Tailwind CSS + Radix UI primitives

## Stack

| Component     | Version           |
| ------------- | ----------------- |
| React         | 19.x              |
| Vite          | 8.x               |
| TypeScript    | 7.x               |
| Apollo Client | 4.x               |
| Tailwind CSS  | 4.x               |
| shadcn/ui     | Manual components |
| Leaflet       | 1.9               |
| Recharts      | 3.x               |

## Routes

| Path                          | Page                | Description                                            |
| ----------------------------- | ------------------- | ------------------------------------------------------ |
| `/callback`                   | OAuth Callback      | Cognito PKCE redirect target; no sidebar/layout chrome |
| `/`                           | Dashboard           | Overview stats, device list, sport breakdown           |
| `/locations`                  | Locations           | OwnTracks GPS points with pagination and device filter |
| `/locations/:id`              | Location Detail     | Single location with all fields                        |
| `/garmin`                     | Garmin Activities   | Activity table with sport filter                       |
| `/garmin/compare`             | Lap Comparison      | Side-by-side lap metrics across activities             |
| `/garmin/segments`            | Saved Segments      | Named route segments (cards + mini-maps)               |
| `/garmin/segments/:segmentId` | Segment Detail      | Segment map, elevation profile, effort leaderboard     |
| `/garmin/:activityId`         | Garmin Detail       | Stats, elevation/speed charts, track map               |
| `/map`                        | Unified Map         | Leaflet map with OwnTracks + Garmin points             |
| `/daily-summary`              | Daily Summary       | Combined daily activity table                          |
| `/daily-summary/:date`        | Daily Summary Day   | Day-level GPS point list with map                      |
| `/references`                 | Reference Locations | Saved location cards                                   |
| `/spatial`                    | Spatial Tools       | Nearby point search and distance calculator            |
| `/geocoding`                  | Geocoding           | Reverse-geocoding coverage and manual trigger controls |

### Daily Summary Day detail (`/daily-summary/:date`)

The day-detail page combines per-day stats, a paginated GPS-point table, and a
Leaflet map of all points for the selected date. Its state is fully driven by
URL search params so views are shareable.

| Param    | Values                                           | Default  | Description                                      |
| -------- | ------------------------------------------------ | -------- | ------------------------------------------------ |
| `page`   | `1..ceil(total/100)`                             | `1`      | 1-based page for the point table (page size 100) |
| `source` | `owntracks` \| `garmin`                          | unset    | Restrict points (and map) to a single source     |
| `order`  | `asc` \| `desc`                                  | `asc`    | Sort points by timestamp                         |
| `color`  | `source` \| `speed` \| `heart_rate` \| `battery` | `source` | Map marker color metric                          |
| `track`  | `1`                                              | unset    | Draw a per-source polyline connecting points     |

Additional interactions:

- **Previous Day / Next Day** buttons navigate day-by-day and are clamped to
  the available `dailySummaryDateRange`.
- **Alt+Left / Alt+Right** keyboard shortcuts trigger Previous/Next Day.
- Out-of-range `?page=` values auto-clamp to the last page (no empty state).
- Clicking a table row pans the map, opens that marker's popup, and sets
  `aria-current="true"` on the row.
- **Export CSV / GeoJSON** downloads up to 10,000 points matching the current
  filter set (source/date) using a separate lazy GraphQL query.

Marker popups are built via DOM `textContent` (never `innerHTML`), so any
identifier/source/timestamp text is rendered safely regardless of content.

## Quick Start

```bash
# Setup
./setup.sh

# Development (hot reload)
npm run dev

# Open
open http://localhost:5173
```

### Prerequisites

- Node.js 26+
- npm

### Development Setup

```bash
git clone https://github.com/stuartshay/otel-data-ui.git
cd otel-data-ui
nvm install         # use Node.js 26 from .nvmrc if using nvm
./setup.sh          # or: npm install
cp .env.example .env.local   # configure environment
npm run dev
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in `SONAR_TOKEN` (only needed
for `make sonar`). The defaults already point at the shared lab gateway and
Cognito pool:

```bash
VITE_GRAPHQL_URL=https://gateway.lab.informationcart.com
VITE_COGNITO_DOMAIN=homelab-auth.auth.us-east-1.amazoncognito.com
VITE_COGNITO_CLIENT_ID=5j475mtdcm4qevh7q115qf1sfj
VITE_COGNITO_REDIRECT_URI=http://localhost:5173/callback
VITE_COGNITO_ISSUER=https://cognito-idp.us-east-1.amazonaws.com/us-east-1_ZL7M5Qa7K
VITE_APP_VERSION=dev
VITE_APP_NAME=otel-data-ui
SONAR_HOST_URL=https://sonar.lab.informationcart.com
SONAR_PROJECT_KEY=otel-data-ui
SONAR_PROJECT_NAME=otel-data-ui
SONAR_TOKEN=<generated SonarQube user token>
```

`VITE_COGNITO_REDIRECT_URI` must match the callback URI registered for the
Cognito app client — use `http://localhost:5173/callback` for local dev.
The deployed environment injects its own values (including the production
redirect URI) into `config.js` from the container's ConfigMap at startup,
so this `.env.local` is only consulted for `npm run dev`/`npm run build`.

## Commands

```bash
npm run dev           # Development server (port 5173)
npm run build         # Production build (tsc -b && vite build)
npm run preview       # Preview the production build locally
npm run codegen       # Regenerate GraphQL types from the gateway schema
npm run codegen:watch # Regenerate on file change
npm run lint          # Oxlint
npm run lint:fix      # Oxlint with auto-fix
npm run lint:md       # Markdown lint
npm run lint:docker   # Dockerfile lint (hadolint; skips gracefully if not installed)
npm run lint:spell    # Spell check
npm run format        # Prettier format
npm run format:check  # Prettier check
npm run lint:all      # All CI-blocking linters (lint, lint:md, lint:docker, lint:spell, format:check)
npm run test          # Vitest watch mode
npm run test:run      # Vitest single run
npm run test:coverage # Vitest coverage run
npm run type-check    # TypeScript check
make sonar            # Coverage + SonarQube analysis
```

`make sonar` loads `.env.local`, requires `SONAR_TOKEN`, generates Vitest
coverage, and runs the local `@sonar/scan` CLI against
`https://sonar.lab.informationcart.com`.

Oxlint checks TypeScript and React code using `.oxlintrc.json`. The CI job
retains the name `ESLint and TypeScript Check` for branch protection. Run
`npm run type-check` to check both TypeScript projects.

Use the npm scripts for linting and unused dependency checks. On Linux x64
CPUs without AVX2 or BMI2, the current [Oxc native builds](https://github.com/oxc-project/oxc/issues/30164)
can crash. On those machines the scripts and staged checks select Oxlint
1.94.0 and run Knip with its parser's WebAssembly build. Other machines use
Oxlint 1.98.0 and the native parser.

## Testing

```bash
npm run test              # Vitest in watch mode
npm run test:run          # Single run
npm run test:coverage     # Coverage report
npx playwright test       # E2E tests (requires running services)
```

## CI/CD

| Workflow           | File                     | Purpose                                                                                                                                   |
| ------------------ | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Lint and Validate  | `lint.yml`               | Oxlint, TypeScript, cspell, markdownlint, hadolint, npm audit, and tests (80% minimum coverage enforced)                                  |
| Docker             | `docker.yml`             | Build and push image to Docker Hub on master merge                                                                                        |
| Update Types       | `update-types.yml`       | Auto-PR when `@stuartshay/otel-graphql-types` is published                                                                                |
| Auto Approve       | `auto-approve.yml`       | Auto-approve renovate[bot]/dependabot[bot] PRs; for stuartshay-authored PRs, request a Copilot review then auto-approve once it completes |
| Validate PR Branch | `validate-pr-branch.yml` | Enforce PR source branch naming (`feature/*`, `fix/*`, etc.)                                                                              |

## Docker

```bash
docker build -t otel-data-ui .
docker run -p 8080:80 -e VITE_GRAPHQL_URL=https://gateway.lab.informationcart.com otel-data-ui
```

## Infrastructure

| Property      | Value                                     |
| ------------- | ----------------------------------------- |
| URL           | <https://data-ui.lab.informationcart.com> |
| Gateway       | <https://gateway.lab.informationcart.com> |
| K8s Namespace | otel-data-ui                              |
| Auth          | AWS Cognito (PKCE)                        |

## Related Repositories

- [otel-data-gateway](https://github.com/stuartshay/otel-data-gateway) — GraphQL BFF
- [otel-data-api](https://github.com/stuartshay/otel-data-api) — REST API
- [otel-ui](https://github.com/stuartshay/otel-ui) — Original React frontend
- [k8s-gitops](https://github.com/stuartshay/k8s-gitops) — K8s deployment
