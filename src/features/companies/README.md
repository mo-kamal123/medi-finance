# Companies

Company administration is available at `/companies` under User Management, only
for Super Admin. The sidebar and direct route share the same check, and the page
also refuses to render the company list for other users.

## Identity and scope

UI visibility uses the authenticated `/Auth/me` profile, through
`AuthProfileContext`. `isSuperAdmin: true` or the `SuperAdmin` / `Super Admin` role
is recognized; spaces, underscores, hyphens and case are normalized. An explicit
`isSuperAdmin: false` takes priority. `Admin` and ordinary company view permissions
do not grant access to company administration. The backend must independently
authorize all endpoints.

The header loads `GET /companies/current` for authenticated users and displays
the company name without CompanyID. Super Admin also sees a switch button; ordinary users see only the name.
No tenant ID is persisted, injected into financial requests, or added to request
headers. Financial data scope continues to come from the JWT and backend.

Each authenticated token mounts a fresh React Query client. Cached company,
invoice, account or other business data from a previous login is not reused by a
later session. This protects frontend display behavior; tenant isolation remains
a backend responsibility.

## Switching the active company

The header switch dialog loads active companies from GET /companies and excludes
the current company. POST /companies/{id}/switch uses the current bearer token.
The returned opaque token replaces localStorage and Redux credentials. The
authenticated layout remounts with a fresh cache and reloads /Auth/me and
/companies/current. Navigation returns home so a record URL from the old company
is not reused. Unsaved form changes are discarded; the dialog explains this.
Other pending mutations block switching. Late authentication errors from the old
token cannot clear the newer session. Failed or malformed switch responses keep
the existing token. No company ID is added to financial requests.

## API contracts

- `GET /companies`: accepts the supplied array response, with optional standard
  `data`/`items` envelopes. Search by code/Arabic/English name is performed locally,
  since no search parameter was specified for this endpoint.
- `POST /companies`: sends only `companyCode`, `nameAr`, `nameEn`. Code is trimmed
  and uppercase, Arabic name is required, English name is optional. Existing codes
  are checked case-insensitively, including inactive companies; the backend is
  authoritative for uniqueness and concurrent creation. Success refreshes the
  list and displays a confirmation.
- `GET /companies/current`: has no company-ID parameter or selector. Loading,
  failure and retry are displayed in the header.
- `POST /users`: company selection is present only for Super Admin creating a
  new user. Only active companies can be selected. Blank selection omits
  `companyID`, so the backend defaults to the authenticated user's company.
  Non-admin creation also omits it, even if a stale form value is present.
  Existing-user edits have no company selector and cannot send `companyID`.
  The backend must verify Super Admin authorization for cross-company creation.

## Errors

A non-login HTTP 401 removes stored token/user data, clears Redux credentials,
and redirects once to `/auth?sessionExpired=1`. Rejected login requests remain
on the login form. HTTP 403 preserves credentials and the current company, and
shows `ليس لديك صلاحية للوصول إلى هذه العملية`. Permission failures are not
retried by the session query client. User form errors use the backend message,
with the standardized Arabic message for 403.

## Checks

Tests use mocked API responses and render the real components. They cover role
and direct-route gating, company search and uppercase/duplicate validation,
company/current/user payloads, optional active-company selection, hidden controls
for non-admins and edits, current-company display without an ID, Super Admin switch visibility,
bearer replacement and switching back, malformed/stale responses,
401-versus-403 behavior, and separate session caches. No live company or user
records are created by these tests.
