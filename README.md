# Five business apps: CRM, document assistant, inventory, job tracker and personal finance

[![CI](https://github.com/sami1507/five-apps/actions/workflows/ci.yml/badge.svg)](https://github.com/sami1507/five-apps/actions/workflows/ci.yml)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-0-2ea44f)
![License: MIT](https://img.shields.io/badge/license-MIT-blue)

Five complete web applications, each with a polished interface, a validated backend and its own business rules. They are built with plain HTML, CSS and JavaScript, and the server uses only the Node.js standard library, so there is nothing to install beyond Node.js itself.

Each app works as a real product: it saves to the server, checks every change, can be installed as an app, and still runs when the server is off.

New to the apps? The [user guide](docs/USER-GUIDE.md) walks through each one screen by screen.

![Launcher](docs/screenshots/hub.png)

## The apps

| App | What it does | Highlights |
| --- | --- | --- |
| **Pulse CRM** | Contacts, deal pipeline and sales reporting | Drag-and-drop pipeline, weighted forecast, activity log, team performance |
| **DocPilot** | AI document assistant | Reads PDF and text files, answers questions with clickable citations, optional Claude answers |
| **Inventix** | Inventory and orders | Orders reserve stock automatically, low-stock alerts, warehouse capacity, restocking |
| **Hireboard** | Job application tracker | Kanban board, interview log, follow-up reminders, source analytics, calendar export |
| **Ledgerly** | Personal finance | Accounts, income and expenses, monthly budgets, cash flow, spending breakdown |

### Screenshots

| | |
| --- | --- |
| ![Pulse CRM dashboard](docs/screenshots/crm-dashboard.png) | ![Pulse CRM pipeline](docs/screenshots/crm-pipeline.png) |
| ![Inventix dashboard](docs/screenshots/inventory-dashboard.png) | ![Inventix products](docs/screenshots/inventory-products.png) |
| ![Hireboard board](docs/screenshots/job-tracker-board.png) | ![Hireboard insights](docs/screenshots/job-tracker-insights.png) |
| ![Ledgerly dashboard](docs/screenshots/finance-dashboard.png) | ![Ledgerly budgets](docs/screenshots/finance-budgets.png) |
| ![DocPilot workspace](docs/screenshots/doc-assistant-workspace.png) | |

## Recovery and release checks

Run `npm test` and `npm run build:pwa`. Serve the backend and regenerated frontend together. Use a fresh test DATA_DIR, open every app once online, create a record offline, reload offline and reconnect. Confirm the record appears exactly once after another reload. In Inventory use the Orders view. Install two apps in one browser and confirm both open offline.

Try editing from two open tabs. An outdated save or reset using If-Match receives HTTP 412. Download the draft before choosing **Use server copy**, then reapply the edits manually. Exported JSON is private. Unversioned API clients remain compatible but cannot detect stale writes. The server expects one Node process per data directory. A batch above 500 operations is held for manual review instead of partially applying it. Storage quota failures require keeping the tab open. Protecting an existing installation does not remove older local copies. Use a distinct browser profile for each deployment.

Before upgrading, finish pending syncs, export unresolved drafts, stop the test server and back up DATA_DIR. Existing JSON files need no conversion. Verify the saved counts and one update after restart. For rollback stop writes, restore the previous server and matching public files, then refresh the installed app online. Preserve the newer data separately before restoring any backup.

## Quick start

Requires **Node.js 20 or newer** (no packages to install).

```bash
git clone https://github.com/sami1507/five-apps.git
cd five-apps
npm start
```

Open <http://localhost:3000>. On first use each app loads realistic sample data, saved to `data/` in the project folder.

**Windows:** double-click `Start Apps.bat`. It starts the server and opens the launcher. To open one app in its own window, run `scripts/open-app.ps1 -App crm` (or `inventory`, `job-tracker`, `finance`, `doc-assistant`). The script starts the server first if it is not already running.

To start over, use **Settings → Restore demo data** in any app, or delete the `data/` folder while the server is stopped.

## Features at a glance

**Storage and sync**
- Every change is sent to the server as a batch. The server validates the whole batch and applies it atomically, so an invalid change never reaches the stored data.
- A status badge in each sidebar shows whether changes are saved.

**Validation and business rules**
- Field-level checks: types, ranges, enums, real calendar dates, email addresses, length limits, duplicate ids.
- Cross-record rules: a deal must point at a real contact, a transaction's category must match its type, stock can never go negative, budgets apply only to expense categories.
- Rejected changes return `422` with the path and reason for each problem.

**Installable and offline**
- Install each app from Chrome or Edge and open it once online. On an unprotected local server, the last confirmed data and unsent edits are stored on that browser. Use only demo data on a trusted device. Offline changes retry on reconnect. With BASIC_AUTH, protected documents stay out of persistent browser storage. Keep the tab open and retry before leaving.
- Opening an app straight from disk (`file://`) still works. It keeps its data in the browser instead of on the server.

**Calendar and reminders (Hireboard)**
- Download a `.ics` file of follow-ups and interviews for Google Calendar, Outlook or Apple Calendar.
- One-click *Add to Google Calendar* for each interview and follow-up.
- Optional browser notifications for due follow-ups.

**Documents and AI (DocPilot)**
- Extracts text from PDF (via PDF.js) and text files, splits it into passages with page numbers, and ranks them with BM25 in the browser.
- Answers cite their passages. Clicking a citation jumps to the source.
- With your own Claude API key (set in Settings), answers are written by Claude from the cited passages. The key stays in your browser.

## Architecture

```
browser (5 apps)  ──  shared/store.js  ──  HTTP/JSON  ──  server (Node.js, no dependencies)
                                                              │
                        validation · business rules · summaries │  atomic writes
                                                              ▼
                                                      data/<app>.json
```

The full picture, including the sync protocol, the security measures and the trade-offs, is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## API

Every app has its own endpoints under `/api/<app>/`:

| Method | Path | Purpose |
| ------ | ---- | ------- |
| GET | `/api/health` | Health check |
| GET | `/api/apps` | List of apps and whether each has data |
| GET | `/api/{app}/state` | The app's full document |
| POST | `/api/{app}/init` | Create the app's first document (sample data) |
| POST | `/api/{app}/sync` | Apply a validated batch of changes |
| POST | `/api/{app}/reset` | Replace the document with the sample data |
| GET | `/api/{app}/summary` | Key figures computed on the server |
| GET | `/api/job-tracker/calendar.ics` | Calendar feed |

```bash
curl http://localhost:3000/api/finance/summary
```

The complete reference, with request examples and each app's rules, is in [docs/API.md](docs/API.md).

## Testing

```bash
npm test
```

The suite runs on Node's built-in test runner and covers:
- the validation rules, the persistence layer and the calendar format;
- every app's business rules and summaries;
- the HTTP API end to end, on a real port with temporary data: initialisation, syncing, rejected changes, restart persistence, reset, security headers and path-traversal protection.

The suite is written for Node.js 20 and newer and has been run on Node 24.

GitHub Actions runs the suite on Node 20, 22 and 24 for every push and pull request.

## Configuration

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `PORT` | `3000` | Port to listen on |
| `HOST` | `127.0.0.1` | Address to bind. Use `0.0.0.0` only on a network you trust |
| `DATA_DIR` | `./data` | Where the app documents are stored |
| `BASIC_AUTH` | none | Optional `user:password`. When set, every page and API call asks for it. Set it before you use `HOST=0.0.0.0` |

The server warns at startup if it is reachable from the network without `BASIC_AUTH`.

## Project structure

```
five-apps/
├── server/
│   ├── index.js          entry point
│   ├── app.js            HTTP routing, static files, security headers, logging
│   ├── service.js        init, sync, reset, summaries, feeds
│   ├── schema.js         validation rules (field-level)
│   ├── store.js          atomic JSON document storage
│   ├── apps/             one module per app: schema, business rules, summary
│   └── lib/              calendar (.ics) and date helpers
├── public/
│   ├── index.html        launcher
│   ├── shared/           design system, UI helpers, store sync layer
│   ├── crm/  inventory/  job-tracker/  finance/  doc-assistant/
├── test/                 unit, business-rule and HTTP tests
├── scripts/build-pwa.js  regenerates manifests and service workers
├── scripts/open-app.ps1  Windows helper: starts the server, opens one app
├── Start Apps.bat        Windows launcher
├── docs/                 user guide, API, architecture and screenshots
└── .github/workflows/    continuous integration
```

## Working on the frontend

After changing anything under `public/`, regenerate the installable-app files so the offline cache picks up the change:

```bash
npm run build:pwa
```

## Limits (on purpose)

This is a portfolio project, so a few things are deliberately simple. The [architecture notes](docs/ARCHITECTURE.md#trade-offs-and-what-i-would-change-next) list them with the changes I would make before a real launch: user accounts and roles (the only protection today is the optional shared password, `BASIC_AUTH`), a database instead of JSON files, and pagination for large datasets.

## License

[MIT](LICENSE) © sami1507
