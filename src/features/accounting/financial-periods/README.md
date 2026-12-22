# Financial periods

`/financial-periods` is linked under Accounting and remains discoverable in the
sidebar. The page provides name search, detail viewing, create/edit, status,
Cairo-today inclusion, audit fields, and confirmed close/reopen actions.

## API integration

The paths are supplied by the task:

- `GET /financial-periods?searchName=`
- `GET /financial-periods/{id}`
- `POST /financial-periods`
- `PUT /financial-periods/{id}`
- `POST /financial-periods/{id}/close`
- `POST /financial-periods/{id}/reopen`
- `GET /financial-periods/resolve?date=YYYY-MM-DD`

The live Swagger endpoint returned HTTP 500.30 during implementation. The user
asked to continue without a sample request/response, so these body conventions
need confirmation against the deployed API:

```json
{
  "nameAr": "مارس 2027",
  "nameEn": "March 2027",
  "periodType": "Monthly",
  "startDate": "2027-03-01T00:00:00",
  "endDate": "2027-03-31T00:00:00",
  "isActive": true
}
```

Create choices use `Annual`, `Monthly`, `Custom`. Existing unknown period type
values are preserved when viewing/editing. Closing is not simulated through an
`isClosed` edit field: it uses its explicit endpoint, with no invented body.
Responses support direct results or `data` envelopes; period lists support arrays
or `items`, `financialPeriods`, `periods`. Resolution accepts a single period
object, optionally under `financialPeriod`/`period`, with `financialPeriodID`,
`financialPeriodId`, or `id`. A numeric resolved ID is also supported. Empty or
ambiguous matches, application failures, closed/inactive periods, invalid dates,
and periods outside the requested date are rejected.

The screen uses `FinancialPeriods.View`, `FinancialPeriods.Create`, and
`FinancialPeriods.Edit` (edit/close/reopen) as the UI permission convention.
Confirm these names with the backend catalog. No permission fallback is added.
The backend is responsible for authorization, overlaps, legal state transitions,
period type/date rules, posted-data restrictions, and audit values.

## Automatic operational assignment

Manual period selectors and hardcoded year/latest-period defaults have been
removed from journal entries, customer/supplier invoices, general invoices,
batch invoices, and cash receipts/payments. These forms display the period for
their selected transaction date through a noneditable query. No period selection
is required by form validation and no manually selected period enters the form
payload builders.

Every affected create/save API resolves the **submitted date again** before the
write. Any stale `financialPeriodID`, `financialPeriodId`, or `financialPeriod`
field is discarded. The fresh resolved ID is sent using the endpoint's existing
field (`financialPeriodID`, or `financialPeriod` for batch invoices). Resolution
failure prevents the write entirely. There is no fallback to the current year,
first period, last open period, or an old record's ID. The server must still
resolve/validate the date and period atomically when persisting the movement.

Existing cash transaction edits only change descriptions/details and do not
accept an editable transaction date or period; that update contract is preserved.
Other operational forms that already have no period selector keep their current
backend-controlled assignment.

Bulk journal posting uses selected records or dates, with no manual period
selector. Report/list filters and the period-driven opening balance and closing
workflows retain their period filters. These filters do not assign a period to a
movement.

Management writes invalidate period catalogs and resolution queries, including
legacy invoice/commercial-paper lookup keys. Operational writes always resolve
fresh even if their displayed query has cached data.

## Validation

Tests cover Cairo date boundaries, period payload validation, CRUD/action paths,
all affected operational write adapters, stale/manual ID replacement, missing and
closed periods, management permissions, and rendered period/transaction fields.
The existing invoice tax, journal balance and bulk-post scope checks also run.
No live financial records were created, closed, reopened, or edited.
