# إعداد الأرصدة الافتتاحية

The routes remain /opening-balance-batches, /new and /:id. The sidebar label is
إعداد الأرصدة الافتتاحية. The editor is a four-stage import/review session, not a
chart-wide entry grid. No account catalog is fetched or rendered until the
optional manual-line dialog opens. Posted sessions are read-only.

## Session lifecycle

Choose a financial period and opening date. Selecting a period defaults the date
to its start date. The session number appears only after saving. Creation uses
POST /opening-balance-batches with financialPeriodID, openingDate and lines.
An empty lines array creates the session before future imports; backend errors
are surfaced if empty sessions are not yet accepted. Optional manual lines may
be included in the initial create request. The UI checks GET
/opening-balance-batches?financialPeriodId= both on selection and before creation,
and directs the user to an existing session. The backend must enforce uniqueness
per company/period atomically to cover concurrent requests.

Permissions remain OpeningBalances.View/Create/Edit/Post. No new chart accounts,
journal entries, balancing lines or frontend aggregate totals are generated.

## Four stages

1. Trial balance: upload/template controls and preview columns for account code,
   name, level, debit, credit, source and detail requirement. Control-account
   metadata marks customer/supplier totals as تحتاج تفصيل.
2. Customers/policies: import control and optional manual entry. Policies are
   searched through GET /customers/accounts. The option label is accountNameAr
   (accountNameEn fallback); accountID, customerID and nullable customerPolicyID
   come from that exact record. No personal policy chart account is requested.
3. Suppliers/batches: preview of supplier, supplier batch, value, paid, remaining,
   opening credit and import status. Direct supplier entry requires backend
   confirmation that no batches exist, and a backend-linked accountID.
4. Review/posting: nine server-value cards, account differences, validation and
   approval, journal link after posting. Unknown values show —, never zero.

The manual modal supports general, customer/policy, supplier, bank and cash
lines. General accounts must be eligible active final accounts; bank/cash mappings
use existing backend identities. Money is nonnegative with two decimal places,
and debit/credit exclude each other. Only selected lines enter the draft. The
create serializer rejects duplicate identities and general/subledger overlap.

## Backend integration still required

The user supplied create, read, validate and approve endpoints. These are wired.
No session update, session posting, trial-balance upload/template, customer import,
supplier import or reconciliation endpoint/schema has been published.

opening-imports.api.js is an independent transport boundary for nonmutating
preview, explicit commit, template download and reconciliation operations. Its
default transports are unavailable and reject explicitly. Upload/template controls
remain visible and disabled with an explanation. No guessed URLs, local Excel
parsing, successful fake previews or calculated reconciliation are used. Once
backend contracts arrive, implement transports and bind upload/preview/commit
controls to them. Saved-session manual edits also require an update endpoint;
currently manual lines can be added only before the initial save.

The legacy POST /opening-balances/batch-aging/import writes to an entire financial
period. This redesigned screen does not call it, copy its amounts into a session,
or pretend its results are linked to the selected session. A session-scoped
supplier-aging import is required for this workflow. Post remains disabled until
a session-scoped posting endpoint is supplied; no period-wide posting substitute
is used.

## Proposed view adapter (pending backend confirmation)

GET /opening-balance-batches/:id continues to provide batchNumber, status,
financialPeriodID, openingDate, lines, errors and journalEntryID. Optional preview
arrays are trialBalanceLines, customerLines, supplierLines. Existing lines are
classified for display when those arrays are absent. These are view-model names,
not a claim about an undocumented backend response; map the published contract
when it becomes available.

Review reads reconciliation.trialBalanceDebit/trialBalanceCredit/difference,
customerTrialBalance/customerDetails/customerDifference and
supplierTrialBalance/supplierDetails/supplierDifference. Optional
reconciliation.accountDifferences rows contain accountNameAr/accountCode,
trialBalanceAmount, detailAmount, difference and isMatched. Explicit top-level
trialBalanceTotalDebit/trialBalanceTotalCredit and existing server difference
are accepted, but transaction totals are never substituted for trial-balance totals.

Validate requires known totals, equal trial-balance debit/credit, zero overall,
customer and supplier differences, no account mismatch/errors, and Draft or
Validated status. Approve additionally requires server Validated status and no
backend validation failure or explicit denial. Both actions fetch the latest
session and check again before calling the endpoint. The server remains
responsible for authoritative matching, deduplication and atomic transitions.

## Checks

Node tests cover the real route rendering, staged previews, manual policy label
and mapping, decimal/duplicate guards, empty-session request shape, existing
period-session detection, unavailable imports, backend-only reconciliation and
permission/status gates. Tests use isolated fixtures; the application supplies
no mock import results. Run node --test --test-concurrency=1 with this folder's
.test.js files, targeted ESLint, and npm run build.
