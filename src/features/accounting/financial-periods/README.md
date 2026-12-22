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

Transaction forms have no manual or read-only period assignment field. Journal
entries, customer/supplier/general invoices, batch invoices, and cash transaction
create/update requests send the movement date and omit financial-period fields.
The backend selects or creates the applicable period automatically.

Legacy `financialPeriodID`, `financialPeriodId`, `financialPeriod`, and
`FinancialPeriodID` values are discarded by the operational API adapters.
There is no frontend `resolve` preflight or client-selected default period.
Backend period-validation errors propagate through the normal save error flow.

Explicit opening-balance and closing administrative period targets, management
APIs (including `resolve`), and report/list filters remain available. These are
not operational period-assignment inputs. Bulk journal posting continues to use
selected records or dates without a manual period-assignment selector.

Management writes invalidate period catalogs, including legacy invoice and
commercial-paper lookup keys.

## Validation

Tests cover Cairo date boundaries, period payload validation, CRUD/action paths,
all affected operational write adapters, omitted legacy period fields, explicit
management resolution, management permissions, and rendered transaction fields.
The existing invoice tax, journal balance and bulk-post scope checks also run.
No live financial records were created, closed, reopened, or edited.
