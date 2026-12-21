# Sophidesk Frontend V2.1

**Frontend-only update for Backend V2.** Read [V2.1-UI-UPDATE.md](V2.1-UI-UPDATE.md) first.

# Sophidesk V2

**Read [V2-UPGRADE.md](V2-UPGRADE.md) first.** V2 extends the V1.9 Updated source. The retained notes below describe the original features; V2 ownership, filtering and migration rules supersede earlier guidance.

# Sophidesk V1.9 — Ticket assignment notifications and compact workspace

Use Backend and Frontend V1.9 together. Flyway V15 records assignment notifications. The header bell displays unread assigned-ticket notices, with task reminders available inside the panel. See the V1.9 notification guide.

 Preserve the existing database and configuration; Flyway V14 adds Graph email thread history and reply assignment. See [Email conversations and assignment](EMAIL-THREADS.md). The V1.7 customer profiles, V1.6.1 email hotfix, Graph consent and V27 3CX template remain in place. Full live integration tests are still required.

## Previous release documentation

# Sophidesk Frontend V1.7 — customer profiles

**Current release:** pair with Backend V1.7 (Flyway V13). New editable customer profile on ticket detail and 3CX contact page, exact backend alias lookup, customer-ticket history, and all saved contact fields in ticket-page search. Phone 1 and WhatsApp 1 are prefilled when the channel supplies a number; email-only profiles can remain without a phone. Existing Microsoft Graph, IMAP/SMTP, reporting, ticket and task behavior, and V27 template remain. See CUSTOMER-PROFILES.md. Use `npm install`, `npm test`, `npm run build`. Serve `dist` through Nginx for LAN users; do not expose the development server.

---
## Historical release notes (V1.7 instructions above take precedence)

# Sophidesk Frontend V1.6 — Microsoft Graph email

Use Backend V1.6 (Flyway V12). Microsoft 365 and Outlook.com now default to Microsoft Graph - Connect with Microsoft. Save disabled, register the Web redirect URI in Entra, authorize the configured mailbox, test, then enable. See [Graph setup](GRAPH-EMAIL-SETUP.md). Legacy modes, V27 XML, dashboard, reports, ticket history and REST polling are retained. Do not expose Vite to the network; build and serve through HTTPS Nginx for remote access. Localhost-only development remains supported. No credentials belong in VITE_* variables.

Run `npm install`, `npm test`, and `npm run build`. For local development only, `npm run dev` binds to localhost. See VERIFICATION.md for checks and remaining live tests.

---
## Previous release notes (historical; V1.6 takes precedence)

# Sophidesk Frontend V1.5

Pair with Backend V1.5. New dashboard KPI cards and date-range Reports page, open/closed/all ticket tabs, open/history task tabs, Super Admin ticket soft-delete actions, and stricter user-ID/extension-matched private after-call notifications. Removed the Customer operations hero banner. Existing V1.4 email provider settings, sidebar, header, permissions and REST polling are unchanged. Reports use TICKETS:READ and server-side access control; admins see all permitted agent stats, normal agents see their own. Follow-up response timing uses known inbound hang-up and later successful outbound call start or accepted message, not ringing time. See backend README for exact formulas and history limits.

On a verified clean machine run `npm install`, `npm test`, `npm run build`. Serve `dist` with Nginx for LAN users. Keep the Vite dev server localhost-only. The portal must be open for after-call polling. Set the correct unique extension in Sophidesk Users and disable the 3CX answer-time contact popup.

## Earlier implementation notes (V1.5 rules take precedence)

# Sophidesk Frontend V1.4 — email integration settings

Use Backend V1.5. The Super Admin's email form now offers Gmail/Google Workspace, Microsoft 365, Outlook.com and custom servers, with provider presets, supported authentication choices, write-only credentials and a separate IMAP/SMTP connection test in Setup. Delegated OAuth2 requires a refresh token issued outside Sophidesk; no interactive consent wizard is included. Review the backend's `docs/EMAIL-SETUP.md` for Azure/Google permissions, mail host allowlist and testing. Changing mailbox/authentication identity clears prior stored credentials; enter replacement credentials. All previous pages and polling are retained. Use HTTPS for real credentials and serve built assets through Nginx; the patched Vite development defaults remain localhost-only.

## Previous V1.3 reference (V1.4 changes take precedence)

# Sophidesk Frontend V1.3

Requires Sophidesk Backend V1.5 with Flyway V11. React JSX / Vite / Tailwind, fixed header/sidebar, Sophidesk branding, Powered by VOIPBIRD. Preserves V1.2.1 patched Vite 6.4.6 and localhost-only dev/preview. Do not copy old node_modules, and do not expose the Vite development server to the LAN. Review SECURITY-UPDATE.md before using a previously exposed host.

- Personal after-call follow-up notification polls every 5 seconds; exact authenticated agent only. Auto-opens ticket on a focused dashboard/contact page when no dialog or text entry is active. Other pages show Open ticket instead of discarding user edits. Ticket details refresh every 10 seconds and ticket list every 15 seconds. No WebSocket. Portal must be running in the browser.
- All assigned ticket/inbox/sales data is filtered by backend owner/participant rules; unassigned work remains a department queue. Super Admin can see all. Actual handling agent and External owner extension are distinct. Configure the agent's 3CX extension and membership in Users.
- Integrations includes the single V27 XML, owner-extension JSON pointer, phone/email request and response mapping and email PHONE/CLASSIFICATION mode. Use the real External customer API contract, not sample fields. Existing classified tickets keep their classification; unresolved email remains pending when External customer API fails.
- Disable 3CX automatic Contact URL opening on answer for each agent. Do not disable call journaling. Only ReportCall creates after-call tasks/tickets.
- Frontend `VITE_PUBLIC_BACKEND_ORIGIN` should be the PBX-reachable API origin, e.g. http://192.168.0.95:8085, not port 5173. Configure CRM UI base URL separately (frontend URL, e.g. http://192.168.0.95:3001 for Nginx).

Run `npm install`, `npm test`, `npm run build` on a verified clean development machine. Serve `dist/` through the included Nginx configuration for LAN access; for local-only dev use `npm run dev`. Use HTTPS and restricted CORS in production. Existing localStorage session/refresh behavior is unchanged. Sign out of old frontend tabs before replacing the UI.

Verification: see VERIFICATION.md. No live browser, full Vite build or backend integration test has been completed here.

---

# Previous frontend reference (V1.3 changes above take precedence)

# Sophidesk Frontend V1.3

Powered by **VOIPBIRD**. React JSX / Vite / Tailwind CSS / Axios / React Router. A frontend source release for the Java 21 Spring Boot modular monolith through **Phase 6**. No demo users, hardcoded credentials, fake statistics, separate application CSS files, Python runtime or backend ZIP.

## V1.3 maintenance release

Fixes the first-visit/login blank screen caused by comparing missing session and profile IDs, and adds regression coverage for signed-out, loading and stale-profile states. REST polling is unchanged; no WebSocket, STOMP or SockJS dependency is added. V1.3 adds the personal call-followup API and customer owner extension; use Backend V1.4.

## Run locally

Use Node.js 20.19+ or 22 LTS and npm. Start the Phase 6 backend with its database migrations applied, on `http://127.0.0.1:8085` (the default). From this folder:

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://127.0.0.1:5173` on the development machine. Sign in using a real backend account, e.g. your provisioned system administrator. Vite proxies `/api` to `DEV_BACKEND_URL`; the default Axios base is `/api/v1`. Change `DEV_BACKEND_URL` if the backend is running on a different trusted host/port. In production, use a same-origin HTTPS reverse proxy (recommended). Alternatively configure `VITE_API_BASE_URL` at build time and set the backend's exact `CORS_ORIGINS`. Never put credentials into `VITE_*`: they are public build configuration. `VITE_PUBLIC_BACKEND_ORIGIN` is optional for provider callback/3CX setup, and should be the PBX/provider-reachable backend origin (no `/api/v1`). HTTP is supported for trusted LAN 3CX tests; external provider callbacks still need HTTPS.

```bash
npm test
npm run build
npm run preview
```

`npm run build` generates `dist/`. `deploy/nginx.conf.example` is an example for deployment at a domain root; replace hostname, TLS paths and upstream. Build with same-origin `/api/v1` for this example. Restrict network access and rate-limit authentication and public webhooks at the reverse proxy. The preview server is not a production web server.

## Folder structure

```text
src/
  auth/                      AuthProvider, ProtectedRoute
  components/                communication history, channel icons, task editor, reply panel
  hooks/                     query/pagination, mutation, directory and assignment lookups
  layout/                    Layout.jsx (Outlet), fixed Header.jsx and Sidebar.jsx
  pages/                     all route screens
  reusable/                  Modal.jsx, DataTable.jsx, RecordEditor, form controls, toasts
  services/                  apiClient.jsx, auth/session and domain API wrappers
  utils/                     permissions, formatting, provider fields and navigation
  App.jsx                    React Router / guarded routes
  main.jsx                   entry point
public/3cx-call-journaling.xml
```

Tailwind 3 directives are imported from the installed `tailwindcss/tailwind.css` package and processed through PostCSS. There is no application-authored `.css` file. All layout styles use Tailwind JSX utility classes, with inline styles for dynamic values. The supplied logo is bundled locally; no external asset/CDN dependency. Fixed desktop header/sidebar, collapsible navigation, mobile overlay menu, responsive table-to-card layouts, dialogs, keyboard focus and consistent green/white enterprise styling.

## Pages and permissions

| Screen | Backend permission(s) / behavior |
|---|---|
| Login / profile | Login, /auth/me, change password, sign out |
| Dashboard | Authenticated; each metric and link gated by actual module read grants |
| Omnichannel inbox | INBOX:READ + TICKETS:READ; replies additionally INBOX:CREATE |
| Tickets / detail | TICKETS:READ; create/update/priority/link/assign respect TICKETS grants |
| Tasks (inside ticket) | TICKETS:READ + TASKS:READ; task action requires corresponding grant |
| Task reminders | TICKETS:READ + TASKS:READ; acknowledgment needs TASKS:UPDATE and permitted owner scope |
| Sales pipeline | SALES_PIPELINE:READ / UPDATE; board groups only the current server page |
| Users / roles / modules / departments | Matching module READ; identity mutations are **Super Admin only** per backend |
| Integrations | Super Admin only, irrespective of assigned INTEGRATIONS grant |
| Audit logs | AUDIT:READ |
| /contacts?phone=%2B971... | 3CX contact screen; TICKETS:READ + INBOX:READ; uses existing inbox search and exact matches |

The role authority is `ROLE_SUPER_ADMIN`, or actual `MODULE:ACTION` authorities returned by `/auth/me`. The sidebar hides unauthorized modules, routes reject direct unauthorized navigation, and write controls are independently checked. The backend remains the security boundary; client checks are not authorization. Current profile is revalidated on focus and every 60 seconds while visible; a permission/department change resets the protected UI. No passwords, role grants or user identity are trusted from localStorage. With no directory-read permission, records may show short UUIDs instead of names. Assignment lookups use the department-scoped backend endpoint and require TICKETS:UPDATE; users without that permission cannot select another owner through the UI.

## Authentication and browser storage

The requested JWT access and refresh tokens are stored together in one `omnicrm.v1.session` localStorage JSON record. This is a deliberate tradeoff to match the current Java JSON-token API, not the safest browser-token design: any same-origin XSS could steal them. Prefer a future HttpOnly Secure SameSite cookie/BFF design for production, and use HTTPS, strict CSP, no third-party script injection, audited dependencies and short access-token expiry in the meantime. No integration/provider credentials are stored in browser storage. Only the sidebar UI preference and a logout tombstone are stored separately.

Axios adds `Authorization: Bearer <accessToken>`, refreshes once on a 401, and retries the original request once. The backend rotates refresh tokens, so Web Locks serializes login/refresh/revocation across same-origin tabs; in-tab concurrent requests share a refresh promise. A second tab reads the latest token pair after acquiring the lock, rather than reusing a rotated refresh token. On logout, invalidate the local session immediately, send BroadcastChannel and localStorage events, revoke the server session where possible, then purge tokens. A stale refresh result cannot restore a signed-out session; stale-session responses are ignored. Tabs must use the same origin and browser profile. Browser storage is not shared across different devices or origins. If Web Locks is unavailable (e.g. insecure HTTP origin), an atomic IndexedDB claim coordinates refresh across tabs, with no claim takeover after uncertainty. If coordination fails or storage is unavailable, the session fails closed and requires sign-in. A successful live HTTP refresh has not been verified against the backend. If refresh fails or its outcome is uncertain, re-login rather than blindly reuse a potentially consumed token. Server revocation failure is explicitly reported; local logout does not prove server-side revocation. Do not log token or provider-secret payloads in browser/server logs.

## Integrations

Only Super Admin can connect accounts. Create starts inactive, then edit and enable after entering approved details. Integration department is immutable; create another configuration to change routing. Existing encrypted values are indicated as configured, never displayed. Blank secret inputs retain the stored value; explicit remove checkboxes clear selected credentials. The generated key is displayed once on create or rotate. Activation is a configuration state, not a connectivity test. Use the single V27 XML under Integrations > Setup. Set the portal URL to HTTP or HTTPS for read-only contact matching. Turn off the answer-time popup in each 3CX client. Only completed call journals trigger ticket/task creation. 3CX handles only calls. WhatsApp, email and social media connect directly to Sophidesk. External customer API settings include both the phone lookup and email-to-phone lookup contract, with separate optional authentication. Mail and External customer API hosts must be approved via backend environment allowlists. Meta provider app permissions and actual account/webhook setup remain external prerequisites.

## Scope and limitations

- Existing Phase 6 REST contracts are used, including zero-based page/size, UUID IDs, full PUT payloads, optimistic versions, and valid status enums. Inbox server-side search is supported; identity, tickets and audit searches are explicitly current-page filters because those endpoints do not support server-side text search. Dashboard metrics come from totals on authorized APIs, not an invented analytics endpoint. The pipeline board counts its current page, not entire stages.
- Activity history, text replies, queued/SENT/UNKNOWN statuses, ticket assignment, priority, tasks and persistent reminders are included. Reminders use polling; no Phase 7 WebSocket or push implementation. Reply retries reuse the original request UUID while text/route remains unchanged. No arbitrary destination field or invented outbound call API. Pending emails are read-only until External customer API lookup routes them to tickets. Provider acceptance does not mean delivered/read.
- The current backend does not expose file/media attachment CRUD, non-email provider connection tests, WhatsApp approved template sending, public forgot-password requests, global task reports, global sales-stage aggregation, SLA/escalation or call recording playback. These are not claimed as functioning UI. Admin reset password and self-service change password are included. Live 3CX/Meta/email/External customer API verification still pending. Use the accompanying Sophidesk Backend V1.4 ZIP.
- Verify the installed backend actually compiles and runs first. The npm registry was unreachable in the authoring environment; dependencies could not be installed and a real Vite/browser build, responsive visual inspection and end-to-end API tests could not be run here. This ZIP contains the complete source tree, not a prebuilt dist or node_modules. The dependency versions are declared in package.json; no generated lockfile is claimed. The available offline TypeScript parser verified JSX/JS syntax and local imports; `npm test` runs dependency-free tests for module authorization, UAE dates, provider fields and session persistence/logout behavior. Run the commands above and complete acceptance tests before deployment.

## Acceptance checklist

1. Bootstrap a real Super Admin, sign in, navigate all modules at 1440/1024/768/390px widths. Verify header/sidebar fixed, sidebar compact mode, mobile overlay, dialogs, cards and scrollable tables.
2. Create roles/modules/departments/users; assign grants/memberships; verify action visibility, direct URL denial and actual backend 403 for unauthorized requests. Test stale version conflicts and deletion constraints.
3. Open two tabs, force access token expiry, issue simultaneous requests, verify only one rotated refresh is used and both tabs continue; sign out with one tab while another refreshes and confirm both return to login. Test account switch, permission revocation, offline logout warning and server session invalidation.
4. Configure separate channel accounts with approved test credentials; verify that no provider secrets appear in GET responses or browser storage. Check webhook key one-time reveal, rotation, activation and destructive clear confirmation. Upload 3CX XML and test the contact route and all four call outcomes.
5. Send distinct incoming test messages from the same verified identity in the same department: verify one active ticket and multiple tasks. Test duplicate delivery, External customer API phone/email lookup, pending email, opportunity OPEN, closed-ticket behavior and department isolation.
6. Reply through configured authorized accounts, verify request UUID deduplication and queue status transitions. Check expiry of standard messaging window, unknown delivery and no automatic resend. Confirm task status, UTC/GST times, reminder acknowledgment, priority ordering and reassignment/transfer constraints.


## V1.9 agent display-name correction

See [AGENT-DISPLAY-NAMES.md](AGENT-DISPLAY-NAMES.md). Deploy both corrected V1.9 archives together; no new database migration is required.
