# CargoTrace — Global Shipment Visibility & Tracking Platform

CargoTrace is a single, unified logistics control tower built with **Laravel 10**, **MySQL/MariaDB** and a lightweight **Vanilla-JS SPA** on top of a JSON REST API (Sanctum). It tracks shipments across **three world lanes in one dataset and one map**:

| Lane region | Example route | Delay threshold | Typical exception | Primary KPI |
| --- | --- | --- | --- | --- |
| Southeast Asia → Europe | Jakarta → Hamburg | 12 h | Customs hold | On-time delivery |
| Asia → North America | Tokyo → New York | 18 h | Weather delay | Average delay |
| Southeast Asia → Australia | Singapore → Melbourne | 24 h | Documentation issue | Exception resolution |

There is no per-scenario grouping: every shipment, chart, map marker and exception lives in the same "one world" view.
link url web hosting : https://cargotrace-production-2a5f823d.up.railway.app/
## Feature overview

- **Authentication & roles** — Sanctum bearer tokens; Admin / Operator / Customer. Authorization is enforced server-side by middleware, not just hidden buttons.
- **Shipment lifecycle** — `CREATED → BOOKED → PICKED_UP → IN_TRANSIT → DELIVERED`, forward-only transitions validated in the service layer (invalid jumps return `422`).
- **Tracking timeline** — timestamped events with location coordinates, exception flags and the acting user; the detail view renders newest-first.
- **Live map** — Leaflet with Esri dark basemap, great-circle (antimeridian-safe) dashed arcs, pulsing current-position markers, origin/destination dots, filters (delayed / on time, lane, status) and a synced shipment side list.
- **ETA intelligence** — deterministic delay rules: 0–6 h **LOW**, 6–24 h **MEDIUM**, >24 h **HIGH**; per-shipment `delay_threshold_hours` override (12 / 18 / 24 per lane).
- **Exception management** — six exception types, four severities, three statuses, resolution hours; raises in-app notifications.
- **Dashboard** — real-data KPIs (total, in transit, delivered, delayed + average, open exceptions, on-time %) plus Chart.js doughnut/bar charts and lane performance bars.
- **Search, filter, sort, server-side pagination** — shipments, exceptions, audit logs, users.
- **Notifications** — bell dropdown + page, unread badge, mark one/all as read.
- **Audit trail** — immutable log of logins, CRUD, status changes, tracking and exception updates (admin only), with actor, IP and JSON details.
- **External weather API** — keyless Open-Meteo integration with 5 s timeout, 10-minute cache and graceful `available:false` degradation ("tracking is unaffected").
- **API reference page** — in-app documentation of every endpoint and the security model.

## Tech stack

- PHP 8.1+, Laravel 10.50, Laravel Sanctum
- MySQL 8 / MariaDB 10.11 (database `cargotrace`)
- Blade shell + custom dark CSS design system (no build step, no Tailwind/npm)
- Vanilla JS SPA with hash router, Fetch, Leaflet 1.9.4, Chart.js 4.4.1 (CDN)
- Open-Meteo (weather), keyless — no API keys stored in the repository

## Demo accounts

All demo passwords are `password`.

| Role | Email |
| --- | --- |
| Admin | `admin@cargotrace.test` |
| Operator | `operator@cargotrace.test` |
| Operator | `operator2@cargotrace.test` |
| Customer | `customer@cargotrace.test` (Rina Kartika) |
| Customer | `andi@borneo-electronics.test` |
| Customer | `meiling@straits-trading.test` |
| Customer | `putri@java-agro.test` |

Seed data: 12 locations, 6 carriers, 24 shipments spread over all three lanes, tracking events, exceptions and audit entries.

## Getting started

Requirements: PHP ≥ 8.1 with `pdo_mysql`, Composer 2, MySQL/MariaDB.

```bash
composer install
cp .env.example .env
php artisan key:generate
```

Set the database in `.env`:

```env
APP_NAME=CargoTrace
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=cargotrace
DB_USERNAME=root
DB_PASSWORD=

WEATHER_API_BASE=https://api.open-meteo.com/v1
WEATHER_TIMEOUT=5
```

Create the database, migrate and seed:

```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS cargotrace CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
php artisan migrate --seed
```

Serve the app (port 8090 is used here to avoid clashing with other local projects):

```bash
php artisan serve --host=127.0.0.1 --port=8090
```

Open <http://127.0.0.1:8090> and sign in. If your environment blocks Composer's security-advisory check for Laravel 10, run `composer config policy.advisories.block false` before `composer install`.

## Architecture

```
app/
  Http/Controllers/Api/   Auth, Shipment, Tracking, Dashboard, Map,
                          Exception, Carrier, Location, User,
                          Notification, AuditLog, Lookup controllers
  Http/Middleware/        EnsureRole (role:admin / role:admin,operator)
  Http/Resources/         ShipmentResource (stable JSON contract)
  Models/                 Shipment, TrackingEvent, ShipmentException,
                          Carrier, Location, User, Notification, AuditLog
  Services/               ShipmentService, TrackingService, EtaService,
                          ExceptionService, NotificationService,
                          WeatherService, AuditLogger
config/cargotrace.php     Status transitions, delay buckets, exception enums
public/js/app.js          SPA (router, views, charts, maps)
public/css/app.css        Design system
resources/views/app.blade.php  SPA shell
```

Key behavior:

- **Transitions** are declared once in `config/cargotrace.php` and enforced by `TrackingService`; `next_statuses` is exposed to the client so the UI only offers valid moves.
- **Delays** are computed deterministically from `estimated_arrival` vs `expected_arrival` and bucketed by `delay_threshold_hours`.
- **Visibility scoping** — customers see only their own shipments/exceptions; `visibleTo()` is applied in every list/dashboard/map query.
- **Pagination contract** — list endpoints return `{ data, meta: { current_page, last_page, total, from, to } }`.

## REST API (summary)

All authenticated routes expect `Authorization: Bearer <token>` and `Accept: application/json`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/register`, `/api/login` | public | Obtain a Sanctum token |
| GET | `/api/user` | auth | Current user + unread count |
| POST | `/api/logout` | auth | Revoke token |
| GET | `/api/meta`, `/api/lookups` | auth | Enums, carriers, locations, customers, lanes |
| GET | `/api/dashboard/stats` | auth | KPI + chart series (role-scoped) |
| GET | `/api/map` | auth | Map points/arcs (`delayed`, `lane_region`, `status`) |
| GET | `/api/weather?lat=&lng=` | auth | Open-Meteo proxy (cached) |
| GET | `/api/shipments` | auth | List: `q, status, carrier_id, lane_region, delayed, date_from, date_to, sort, dir, page, per_page` |
| GET | `/api/shipments/{id}` | auth | Detail incl. `next_statuses`, items, ETA |
| POST/PATCH/DELETE | `/api/shipments[/{id}]` | admin, operator | Create / update / delete |
| GET | `/api/shipments/{id}/tracking` | auth | Timeline |
| POST | `/api/shipments/{id}/tracking` | admin, operator | Add event (optional status change) |
| GET | `/api/shipments/{id}/exceptions` | auth | Shipment exceptions |
| POST | `/api/shipments/{id}/exceptions` | admin, operator | Log exception |
| GET | `/api/exceptions` | auth | List: `status, severity, type, shipment_id, page, per_page` |
| PATCH | `/api/exceptions/{id}` | admin, operator | Update status/severity |
| GET | `/api/notifications` | auth | Own notifications + unread count |
| PATCH | `/api/notifications/{id}/read`, `/api/notifications/read-all` | auth | Mark read |
| GET/POST/PATCH/DELETE | `/api/carriers[/{id}]` | read: auth; write: admin | Carrier CRUD |
| GET/POST/PATCH/DELETE | `/api/locations[/{id}]` | read: auth; write: admin | Location CRUD |
| GET/POST/PATCH/DELETE | `/api/users[/{id}]` | admin | User administration |
| GET | `/api/audit-logs` | admin | Audit trail: `q, action, entity_type, page, per_page` |

Example: advance a shipment and add a tracking event.

```bash
TOKEN=$(curl -s -X POST http://127.0.0.1:8090/api/login \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"email":"admin@cargotrace.test","password":"password"}' | jq -r .token)

curl -s -X POST http://127.0.0.1:8090/api/shipments/1/tracking \
  -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" -H "Content-Type: application/json" \
  -d '{"status":"BOOKED","event_time":"2026-12-01T09:00:00","location_id":5,"description":"Booking confirmed"}'
```

## Security

- Passwords hashed via Laravel `hashed` cast (bcrypt); Sanctum tokens, no credentials in localStorage beyond the bearer token.
- Role middleware on every write route; customers are additionally scoped by queries, and the API returns `403` for forbidden actions.
- Mass-assignment protection via explicit `$fillable` on every model; all input validated with `FormRequest`-style rules in controllers.
- Eloquent query builder only (no raw SQL string interpolation) → SQL-injection safe; Blade/SPA escapes all user output → XSS safe.
- Secrets live in `.env` (git-ignored); `.env.example` documents only key names. The weather provider needs no key at all.
- Error responses are native JSON (`422` validation map, `401`, `403`, `404`) without stack traces; `APP_DEBUG=false` for production.

## Verification checklist

1. `php artisan migrate:fresh --seed` succeeds; dashboard shows 24 shipments, 3 Chart.js charts.
2. Login as each role via the quick-access buttons; customer sees 6 own shipments and no admin nav; `#/users` and `#/audit` redirect for non-admins.
3. Create a shipment, advance CREATED→BOOKED, add a tracking event, log an exception, delete it — timeline, badges, notifications and audit logs update.
4. Invalid transition (e.g. POST `status: DELIVERED` on a `CREATED` shipment) returns `422` with a message.
5. World map: all/on-time/delayed chips, lane and status selects update arcs and the side list; weather widget shows live data at the latest position.
6. List pages: search, filters, sort and pagination hit the server (`per_page`, `page` in the query string).

Automated tests are optional per the brief; the API is also verifiable with the curl snippets above. `vendor/bin/phpunit` is available if you add tests.

## Deploy to Railway (Docker + MySQL)

The repository ships a production container: `Dockerfile`, `docker-entrypoint.sh`, `railway.json` and `.dockerignore`. The entrypoint binds Apache to Railway's `$PORT`, waits for MySQL, runs `php artisan migrate --force`, optionally seeds, and starts the server. `/health` is the health-check endpoint.

1. **Create the project** — in Railway choose *New Project → Deploy from GitHub repo* (push this folder to GitHub first) or run `railway up` from this folder with the Railway CLI (the folder does not need to be a git repo).
2. **Add MySQL** — *New → Database → MySQL* in the same project.
3. **Set the app service variables** (use *Add Reference* so the MySQL names resolve automatically):

   ```env
   APP_NAME=CargoTrace
   APP_ENV=production
   APP_DEBUG=false
   APP_KEY=<run: php artisan key:generate --show>   # recommended; otherwise the entrypoint generates an ephemeral key
   APP_URL=https://<your-domain>          # update after step 4
   DB_CONNECTION=mysql
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_DATABASE=${{MySQL.MYSQLDATABASE}}
   DB_USERNAME=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   LOG_CHANNEL=stderr
   SEED_ON_BOOT=true                      # first deploy only, see note below
   ```

4. **Generate a public domain** — service *Settings → Networking → Generate Domain*, then set `APP_URL` to that `https://…railway.app` address and redeploy.
5. **First boot** — the container waits for the database, migrates, seeds the demo dataset and serves the SPA. Open the domain and log in with the demo accounts.

> **Important:** `SEED_ON_BOOT=true` runs `db:seed`, and the seeder truncates all tables. Remove the variable after the first successful boot so later deploys never wipe data.

Notes:

- Containers on Railway have an ephemeral filesystem: file-based sessions/cache reset on redeploy. That only logs users out; add a `sessions`/`cache` table or Redis later if persistence matters.
- The image installs `pdo_mysql`, `mbstring`, `zip`, `bcmath` and `opcache`, rewrites Apache's document root to `public/`, enables `mod_rewrite` and trusts the platform proxy so HTTPS asset URLs are generated correctly.
- Build and runtime logs are visible in the Railway dashboard; MySQL backups/inspection are available from the database service.

## Deployment notes (general)

- Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` to the public URL, then `php artisan config:cache route:cache` (skip `route:cache` here — `routes/web.php` uses closures, which cannot be cached).
- Point the web root at `public/`; keep `.env` outside version control and rotate `APP_KEY` per environment.
- MySQL/MariaDB with utf8mb4 is sufficient; the app needs outbound HTTPS access to `api.open-meteo.com` (optional — the UI degrades gracefully).
