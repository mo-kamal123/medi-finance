# Journal entry lookups and automatic periods

- Journal customer searches use `GET /customers/accounts`, including search,
  active-account filtering and selected-customer loading. Supplier search keeps
  using its existing supplier endpoint. Other party pickers keep their existing
  behavior unless they opt into `customerSearchSource="accounts"`.
- Customer account choices display `accountNameAr`, for example
  `Domty - 2163-153`. Distinct customer policies stay separate: selection,
  highlighting and edit-time cache keys use both `customerID` and
  `customerPolicyID`. Only duplicate records for that same pair are collapsed.
  Create/update details send both numeric IDs, with a null policy for customers
  without one. Clearing a customer or choosing a supplier clears the policy.
  Account-code based invoice selectors retain their existing raw account data.
- New journal type choices, entry filters and general journal report filters use
  `GET /journal-entries/types`. String values or backend value/name/code objects
  retain their values and Arabic/display labels. Failures are shown rather than
  silently supplying a hardcoded choice list. Historical display labels are not
  used to generate new options.
- Journal, invoice, batch-invoice and cash forms no longer show a financial period
  field or call `/financial-periods/resolve` before saving. Their API adapters
  omit legacy period keys and send the transaction date. The backend owns automatic
  period creation/selection and accounting validation.
- Administrative opening-balance and closing targets, financial period management,
  and report filters retain their explicit period IDs, as requested.

The live OpenAPI journal detail schema was checked on 2026-12-22 for numeric
`customerID` compatibility. Lookup responses are untyped in that schema, so
adapters normalize the established array and `data` envelope formats.

Tests cover the exact lookup paths and parameters, customer/account identity
separation, distinct policy selection and edit labels, both IDs in create/update
payloads, dynamic type labels, payload omission,
backend save errors, and rendered headers without financial-period controls.
