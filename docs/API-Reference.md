# API Reference

[← Home](Home.md) · See also [Server](Server.md) · [Client](Client.md) · [Security](Security.md)

Two distinct "API" surfaces exist in this repo:

1. **Server routes** — endpoints the `src/server` Express app itself implements (small; mostly
   proxy/session/page-shell logic).
2. **Client API layer** — `src/client/src/api/*.js` functions that call backend microservices,
   either through the server's proxy routes or directly via NGINX/`clientProxy.js`.

This repo does not implement the Core/Auth/Dictionary/Execution/Report/Search services
themselves — only their client-facing contracts as consumed here.

## Server routes

### `src/routes/login.js`

| Method & path | Auth required? | Behavior |
|---|---|---|
| `GET /login` | No | Renders `login.ejs`. If already authenticated, redirects to `?next` (or `/`). |
| `POST /login` | No | Body: `{ username, password }`. Calls `AUTH_LOGIN_URL` with HTTP Basic auth + `X-AUTH-METHOD` header. On success (`200`), sets `access_token`, `access_token_timeout`, `expiration_date` cookies and redirects to `?next`. On failure, re-renders the login page with an error message (never the raw upstream error). |
| `GET /logout` | No | Best-effort `POST` to `AUTH_LOGOUT_URL` with the current token, then clears all three auth cookies and redirects (to `/` or `/login?next=...`). |
| `GET /renew` | Requires an existing `access_token` cookie (redirects to login otherwise) | `POST`s to `AUTH_REFRESH_TOKEN_URL`; on `200`, verifies the new JWT and resets `access_token`/`expiration_date` cookies (30-minute cookie `expires`), returns `200 {}`. On `403` from the auth service, redirects to `/logout`. Otherwise passes the upstream status through with an empty JSON body. |

Also exports `logoutRequest(req, res)`, reused by `middleware/session.js` to force-logout on an
expired/invalid JWT.

### `src/routes/pages.js`

Each route renders one SPA shell with the configured bundle filename as a template local; all
require authentication (mounted after `loginRequired`):

| Path | Template | Local passed |
|---|---|---|
| `GET /` | `spa/dashboard` | `dashboard_js_bundle` |
| `GET /admin` and any `/admin/*` (regex) | `spa/admin` (`403` page unless the token has the `admin` scope) | `admin_js_bundle` |
| `GET /authoring/:procedureId/:version` | `spa/authoring` | `authoring_js_bundle` |
| `GET /procedures/:procedureId` | `spa/authoring` | `authoring_js_bundle` |
| `GET /procedures` | `spa/authoring` | `authoring_js_bundle` |
| `GET /executions` | `spa/executions` | `executions_js_bundle` |
| `GET /reporting` | `spa/reporting` | `reporting_js_bundle` |
| `GET /search` | `spa/search` | `search_js_bundle` |
| `GET /execute/:venueId` | `spa/execution` | `execution_js_bundle` |
| `GET /execute_spa/:venueId/:executionId` | `spa/execution` | `execution_js_bundle` |
| `GET /execute/as_run/:executionId` | `spa/execution_as_run` | `execute_as_run_js_bundle` |
| `GET /project_configuration/*` (regex) | `spa/project_config` | `project_config_js_bundle` |
| `GET /venues/:venueId` | `spa/venue_detail` | `venue_id`, `venue_detail_js_bundle` |

A code comment notes that other admin sub-pages present in the old Django views
(`manage_venues_page`, `manage_roles_page`, etc.) were **dead code** (unreferenced by any URL)
and were intentionally not ported.

The legacy server-mediated proxy routes `/core/*`, `/dictionary_service/*` and
`/authentication_service/*` (`routes/core.js`, `dictService.js`, `authService.js`) were removed in
the ui scope-audit round (UI-03): nothing in the Vue client called them, and the role routes dropped
`venue_group_id`. Those paths now return the 404 page.

### `src/routes/fileServer.js` / `src/routes/clientProxy.js`

Not application routes but **generic reverse proxies** — see [Server](Server.md#route-modules)
and [Architecture](Architecture.md) for prefixes and behavior.

`GET /file_server/<bucket>/<path>` (after `loginRequired`) answers with an `X-Accel-Redirect` to
NGINX's internal `/file_server_internal/` location. The path is refused (404 page) when it is empty,
contains a `.` or `..` segment, a backslash or a control character, or, when `MEDIA_BUCKET` is set,
does not start with that bucket. Empty segments (`//`) are dropped, and every segment is
percent-encoded again for NGINX, so file names with spaces, `%`, `?` or `#` are served as files.

## Client API layer

All modules live in `src/client/src/api/` and share the
`transport` axios instance from `transport.js` (Bearer token attached automatically). Common
pattern: each function `await`s a `transport.<verb>()` call, `catch`es errors with
`console.error`, and returns either the parsed `response.data` or a sentinel
(`null`/`undefined`/`{ error }`) rather than re-throwing — see
[Error-Handling](Error-Handling.md#1-api-layer-error-swallowing).

Representative functions (not exhaustive — see each file for the full list):

- **`procedures.js`**: `getProcedures(params)` (list, with pagination/filter/sort →
  `{ procedures, total }` using the `X-Total-Count` response header),
  `getProcedureVersions(procedureId, options)`, `getProcedure(procedureId)`.
- **`authoring.js`** (16 KB) — CRUD for procedure elements/steps during authoring: creating,
  moving, copying, deleting elements, updating step content, managing the step palette. Backs
  most of `authoring-store.js`'s actions.
- **`execution.js`** (18 KB) — execution lifecycle and per-element execution actions (save
  input, redline, comments-on-elements, time references, file attachments) — see
  `core-urls.js::coreExecutionUrls` for the full endpoint surface it targets
  (`elements`, `comments`, `elementFile`, `commentFile`, `modify`, `justify`,
  `move`, `copy`, `refresh`, `status`, `search`, `break_points`, `switch_wait_flag`, ...).
- **`comments.js`** — element/execution comment thread CRUD, used by `comments-store.js`.
- **`dictionary.js`** (25 KB) — SSE/flight dictionary CRUD, cmd/evr/eha browsing — client-side
  counterpart to the removed `dictService.js` server routes; all dictionary calls go **directly**
  to `/dict_server/...`.
- **`venue.js`** — venue CRUD/status, consumed by `dashboard-store.js`/`venue-detail-store.js`.
- **`admin.js`** — role/permission/venue-group admin operations, calling `admin-urls.js`
  endpoints.
- **`report.js`**, **`search.js`** — report generation and cross-execution search, targeting
  `REPORT_API_URL`/`SEARCH_API_URL` via the `/report_server`/`/search_server` proxy prefixes.
- **`auth.js`** — `getUsers(userName)`, `getLdapUsers(userName)`, `getLdapGroups(groupName)`,
  all calling `/auth_server/api/v2/...` directly (NGINX/`clientProxy.js`).
- **`admin.js`** — admin calls to the auth service, including the API key calls `getApiKeys`,
  `createApiKey`, `updateApiKey` and `deleteApiKey` (`/auth_server/api/v2/api_keys`). `createApiKey`
  resolves with the full key, which the server returns only once; the UI never stores it. The page is
  `/admin/api_keys` (`modules/admin/api-keys/`, admin scope only).

### URL builder modules

`core-urls.js`, `dict-urls.js`, `admin-urls.js`, `report-urls.js`, `search-url.js`
centralize path construction as plain object literals of functions (e.g.
`coreExecutionUrls.elements(executionId, elementId)`), so the request functions above never
hand-build URL strings. When adding a new endpoint, add the builder here first, then a
function in the matching `api/*.js` module — see [Extending](Extending.md).

## Related pages

- [Server](Server.md) — middleware context each route runs behind (auth, CSRF, etc).
- [Security](Security.md) — how the Bearer token these routes/functions rely on is obtained.
- [Data-Flow](Data-Flow.md) — concrete call sequences through this API surface.
- [Error-Handling](Error-Handling.md) — how failures from these calls surface to the user.
