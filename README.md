# Piral + Rails Engines + GraphQL Gateway Spike

Monorepo spike for 3 HR microfrontends + services:
- New hires
- Rehires
- Terminations

Each domain provides CRUD for:
- firstName, lastName
- residentState, location, division, position (dropdown selections)

A Node GraphQL gateway sits between the Piral shell/pilets and Rails.
Rails is a single app hosting 3 mounted engines; data is mocked in-memory.

## Ports
- Piral shell: `1234`
- Pilet feed (pb): `9000`
- GraphQL gateway: `4000` (`/graphql`)
- Rails (host app + engines): `3000`
- Kafka (docker-compose): `9092`

## Run Kafka

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/infra
docker compose up -d
```

## One-command dev (root)

From the repo root you can bootstrap dependencies and run everything with a single command:

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project
npm install
npm run bootstrap
npm run dev
```

Then publish the pilets to the local feed (run in a separate terminal, and re-run after pilet changes when you want to refresh the feed):

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project
npm run publish:pilets
```

Optional Kafka helpers:

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project
npm run kafka:up
```

Note: `npm run dev` will also attempt to start Kafka via Docker Compose; if Docker isn’t running it will skip Kafka and still start the other services.

## Run Rails

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/services/rails/hr_backend
bundle install
bundle exec rails server -p 3000
```

- Engines are mounted at:
  - `GET/POST/PATCH/DELETE http://localhost:3000/new_hires`
  - `GET/POST/PATCH/DELETE http://localhost:3000/rehires`
  - `GET/POST/PATCH/DELETE http://localhost:3000/terminations`

## Run GraphQL Gateway

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/services/gateway
npm install
npm run dev
```

GraphiQL: `http://localhost:4000/graphql`

## Run Piral (shell + local pilets)

### 1) Start a local pilet feed

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/apps/piral-shell
npm --prefix /Users/ivanraybuglosa/Documents/Projects/piral-rails-project run dev
```

### 2) Publish pilets to the local feed (new terminal)

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/apps/pilets/new_hires
npm run build

cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/apps/pilets/rehires
npm run build

cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/apps/pilets/terminations
npm run build
```

### 3) Start the Piral shell (new terminal)

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/apps/piral-shell
npm install
npm start
```

Open: `http://localhost:1234/`

## Routes

Shell:
- `/` dashboard (stats from GraphQL gateway)

Pilets:
- New hires:
  - `/new_hires/`
  - `/new_hires/new`
  - `/new_hires/:id`
  - `/new_hires/:id/edit`
- Rehires:
  - `/rehires/`
  - `/rehires/new`
  - `/rehires/:id`
  - `/rehires/:id/edit`
- Terminations:
  - `/terminations/`
  - `/terminations/new`
  - `/terminations/:id`
  - `/terminations/:id/edit`

## Semian simulation

All GraphQL mutations accept `semianState`:
- `ok`
- `timeout`
- `failed`

The gateway forwards this to Rails via `x-semian-state`.
Rails engines simulate the behavior by performing a Semian-protected Net::HTTP call to `GET /semian_probe?mode=...`.

## Kafka events

Rails publishes best-effort events to:
- `new_hires.events`
- `rehires.events`
- `terminations.events`

(If Kafka is not running, the request still succeeds; a warning is logged.)

## Spike documentation (architecture + flows)

### High-level architecture

```mermaid
graph LR
  user[Browser] --> shell[Piral_Shell]
  shell --> feed[Pilet_Feed]
  shell --> pilets[Pilets]
  pilets --> gw[GraphQL_Gateway]
  gw --> rails[Rails_Host_App]
  rails --> engines[Rails_Engines]
  rails --> kafka[Kafka]
```

Legend:
- `Piral_Shell`: `apps/piral-shell` (dev: `:1234`)
- `Pilet_Feed`: `services/pilet-feed` (dev: `:9000`, feed endpoint: `/api/v1/pilet`)
- `Pilets`: `apps/pilets/*` (loaded dynamically by the shell)
- `GraphQL_Gateway`: `services/gateway` (dev: `:4000/graphql`)
- `Rails_Host_App`: `services/rails/hr_backend` (dev: `:3000`)
- `Rails_Engines`: mounted engines: `/new_hires`, `/rehires`, `/terminations`
- `Kafka`: docker compose (dev: `:9092`, optional)

### Request flow: UI → Gateway → Rails engine

```mermaid
sequenceDiagram
  participant UI as Pilet UI (React)
  participant Shell as Piral Shell runtime
  participant GW as GraphQL Gateway (Yoga)
  participant Rails as Rails host + engines
  participant Kafka as Kafka (optional)

  UI->>GW: POST /graphql (mutation/query)
  Note over UI,GW: semianState forwarded via header x-semian-state
  GW->>Rails: POST/GET /new_hires|/rehires|/terminations (JSON)
  Rails-->>Kafka: publish event (best-effort)
  Rails-->>GW: JSON response (or JSON error)
  GW-->>UI: GraphQL response (or GraphQL error)
  Note over UI: UI shows humanized error messages + timing (where implemented)
```

### Local pilet feed vs Piral Cloud feed

- **Local feed (dev)**: `services/pilet-feed/server.js` scans `apps/pilets/*/dist/index.js` and exposes:
  - **Feed**: `GET http://localhost:9000/api/v1/pilet`
  - **Bundles**: `GET http://localhost:9000/pilets/<pilet>/index.js`
- **Piral Cloud (hosted)**:
  - The shell fetches pilets from the feed URL (`__PILET_FEED_URL__`).
  - Publishing uses an API key **only** on your machine/CI (never in the browser).

### Publishing pilets to Piral Cloud

This repo adds a root-level publish workflow that uses env vars:

- `PIRAL_FEED_URL`: Piral Cloud feed endpoint, e.g. `https://feed.piral.cloud/api/v1/pilet/ws-spike`
- `PIRAL_FEED_API_KEY`: secret API key for publishing

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project
export PIRAL_FEED_URL="https://feed.piral.cloud/api/v1/pilet/ws-spike"
export PIRAL_FEED_API_KEY="***"
npm run publish:cloud
```

### SSR (Node + Express) for the shell

Only the **shell chrome** is server-rendered. Pilets remain CSR.

- **SSR server**: `apps/piral-shell/ssr/server.ts`
  - Serves static assets from `apps/piral-shell/dist/release`
  - Renders `apps/piral-shell/ssr/SsrShell.tsx` and injects it into `dist/release/index.html`
  - Injects `window.__PILET_FEED_URL__` from `PILET_FEED_URL` (or `PIRAL_FEED_URL`) so production can point to Piral Cloud without rebuilding the shell

Run:

```bash
cd /Users/ivanraybuglosa/Documents/Projects/piral-rails-project/apps/piral-shell
npm run build:ssr
export PILET_FEED_URL="https://feed.piral.cloud/api/v1/pilet/ws-spike"
npm run start:ssr
```

## Rails ↔ Rails communication (engine-to-engine)

This spike demonstrates **two ways** for Rails engines to validate against each other:

### 1) In-process (Ruby call)

One engine directly reads another engine's in-memory repo (fast, no HTTP):
- Example: `NewHires::Repo.instance.all.any? { ... }`

Pros:
- Fast, no network, no deadlock risk.

Cons:
- Tightly coupled (same process), not representative of a true distributed boundary.

### 2) HTTP (call back into Rails)

One engine calls an HTTP endpoint in another engine, e.g.:
- `GET /new_hires/exists?firstName=...&lastName=...`
- `GET /terminations/exists?firstName=...&lastName=...`

Pros:
- Simulates a real “service boundary”
- Lets you test timeouts / Semian behaviors

Cons:
- Requires Rails dev config to allow concurrency (to avoid deadlocks on self-calls)

#### How the mode is chosen

The GraphQL gateway forwards a mode header:
- `x-verify-mode: in_process` (default)
- `x-verify-mode: http`

#### Scenario rules implemented

- **Create Rehire** (`POST /rehires`):
  - Must exist in **Terminations**
  - Timing is measured and included in the error string (`(validation: XXms)`), plus `x-validation-ms` header on success

- **Create Termination** (`POST /terminations`):
  - Must exist in **New Hires**

#### Files to look at

- Rehires validation:
  - `services/rails/hr_backend/engines/rehires/app/controllers/rehires/employees_controller.rb`
  - `services/rails/hr_backend/engines/rehires/app/services/rehires/new_hires_verifier.rb`
  - `services/rails/hr_backend/engines/rehires/app/services/rehires/terminations_verifier.rb`

- Terminations validation:
  - `services/rails/hr_backend/engines/terminations/app/controllers/terminations/employees_controller.rb`
  - `services/rails/hr_backend/engines/terminations/app/services/terminations/new_hires_verifier.rb`
  - `services/rails/hr_backend/engines/terminations/config/routes.rb` (`/exists`)

