# Opening balance batches

The module is available under Accounting at `/opening-balance-batches`, with
`/new` and `/:id` screens. Permissions match the backend's `OpeningBalances` resource:

- View pages and reports: `OpeningBalances.View`.
- Create drafts and import aging: `OpeningBalances.Create`.
- Validate/review: `OpeningBalances.Edit`.
- Approve/post: `OpeningBalances.Post`.

The former `OpeningBalanceBatches` resource and temporary `GeneralLedger` fallback
are no longer used. The sidebar entry remains visible when access is denied.
The backend must enforce authorization for every write operation.

## Verified backend contracts

Checked against the configured API's `/swagger/v1/swagger.json` on 2026-12-22.

| Operation                                          | Endpoint                                              |
| -------------------------------------------------- | ----------------------------------------------------- |
| List batches                                       | `GET /api/opening-balance-batches?financialPeriodId=` |
| Create draft                                       | `POST /api/opening-balance-batches`                   |
| Read batch                                         | `GET /api/opening-balance-batches/{id}`               |
| Validate                                           | `POST /api/opening-balance-batches/{id}/validate`     |
| Approve                                            | `POST /api/opening-balance-batches/{id}/approve`      |
| Final accounts                                     | `GET /api/accounts/final`                             |
| Bank accounts                                      | `GET /api/BankAccounts/list?isActive=true`            |
| Customer account/policy mappings, loaded on expand | `GET /api/customers/{customerId}/accounts`            |
| Supplier details, loaded on expand                 | `GET /api/suppliers/{id}`                             |
| Outstanding cheque reference                       | `GET /api/bank-reports/outstanding-cheques?asOfDate=` |
| Import existing batch-aging file                   | `POST /api/opening-balances/batch-aging/import`       |

The aging import uses multipart fields `File` and `FinancialPeriodId`. It writes
balances for the **financial period**, not lines in the selected draft. Its scope
is explained and confirmed before submission. Imported amounts are never copied
into the draft. Local direct-supplier entry is disabled after a successful import
in the same editor session. Persistent cross-session deduplication belongs in
backend validation.

The create payload uses the published `OpeningBatchRequest` and
`OpeningBatchLineRequest` fields. The UI never creates a chart account or journal
entry and never sums balances, calculates a difference, chooses a balancing
account, or converts currencies.

## Required backend work before the full requested workflow is available

1. **Update draft:** publish a batch-scoped update endpoint, allowed statuses,
   concurrency token and request schema. Currently all saved batches are read-only;
   validation and approval remain available when eligible. The UI does not simulate
   updates by creating duplicate batches or modifying standalone opening balances.
2. **Post batch:** publish a batch-scoped posting endpoint and journal response.
   The existing `POST /opening-balances/post/{financialPeriodId}` posts a whole
   period and is deliberately not used by a batch Post button.
3. **Customer Excel import:** publish a nonmutating preview endpoint and an explicit
   commit endpoint scoped to a batch/period. The file columns are `CustomerOldID`,
   `CustomerName`, optional `PolicyID`, `OpeningDebit`, `OpeningCredit`, `Description`.
   Preview must return valid/rejected counts, row numbers and reasons. Account
   assignment and customer matching must happen on the server. The UI displays
   the format and clearly marks upload/preview unavailable until these exist.
4. **Batch-scoped lazy hierarchy and totals:** supply account/customer/policy and
   supplier/batch endpoints with authoritative opening totals. Existing catalog
   endpoints are used lazily only for new-draft mappings; they do not provide
   period-scoped accounting totals. Saved lines come from the mandatory batch GET.
   Optional `accountTotals`, `customerTotals`, `supplierTotals` are displayed only
   when supplied. No client-side aggregate substitutes are used.
5. **Cash and supplier mappings:** expose an explicit existing cash-account list
   or cash metadata on final accounts; expose the linked account and explicit
   `hasBatches`/`batchCount` information for direct supplier entry. The UI refuses
   to infer account identities from names/codes or assume a missing batch list
   means the supplier has no batches. Customer policy mappings similarly need
   `accountID`, `customerID`, and nullable `customerPolicyID`.

## Response data used by the UI

OpenAPI declares these endpoints' responses as untyped `200` responses. Live
financial data was not accessed. Adapters accept direct results or `data`
envelopes. Lists accept arrays or `items`/`batches`/`accounts`/`rows` collections.
Batch IDs accept `openingBalanceBatchID`, `batchID`, or `id` (and camel-Id variants).

Expected batch fields include `batchNumber`, `financialPeriodID`, `openingDate`,
named `status` (`Draft`, `Validated`, `Approved`, `Posted`), `lines`, `totalDebit`,
`totalCredit`, `difference`, audit names/dates, and optional `journalEntryID` /
`journalEntryNumber`. Totals may also be nested in `totals`, with
`totalOpeningDebit`/`totalOpeningCredit` aliases. Missing totals display as unknown,
never zero. Numeric status enum values require a documented mapping before writes
are enabled.

Validation accepts `validationErrors` or `errors`, including problems with
`section`, `rowNumber`, and `message`. `isValid: false` and `success: false` prevent
approval, including HTTP-200 validation failures. Approval also requires the
server status `Validated`, a known numeric zero difference, no validation errors,
and no explicit `canApprove: false`. The batch is fetched again before an action.
Posted batches have no write actions or editable inputs.

Money input accepts nonnegative decimal values with at most two decimal places;
a positive debit clears/disables credit and vice versa. Duplicate line identities
and general/subledger overlap are rejected before creating the request. The
backend remains responsible for accounting validation, authoritative status
transitions, immutability, duplicate detection and atomic posting.

## Checks

Run `node --test src/features/accounting/opening-balances/*.test.js` for payload,
API, permission, validation and rendered-route checks. Run targeted ESLint and
`npm run build` for integration validation.
