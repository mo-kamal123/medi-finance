# General ledger table

The general ledger and customer/supplier statements share a single flat table.
Every movement displays its account code/name, date, debit, credit, running balance,
description, cost center, party, reference, financial period, currency, source and
linked journal number directly as columns. No account cards, expand controls,
hidden details or column picker are required. The table scrolls horizontally.

Transactions stay grouped by account, with a subtotal row per account and a final
debit/credit total. Running balances remain account-specific and are never summed
across accounts. Totals are calculated from loaded movement rows, excluding the
subtotal rows, and are labeled as partial until loading completes. Balance mode
uses one table with all available business fields as columns.

Account pages load automatically using the existing bounded two-request loader.
Original filters are preserved together with accountId, pageNumber and pageSize.
Existing rows remain visible during loading and failures; errors identify the
account and provide retry. Filter changes remount the table and cancel stale work.
The main ledger passes its response metadata and applied filters to the loader.

The loader relies on server pagination metadata to detect incomplete results.
Plain arrays without pagination metadata are treated as complete responses.
No live financial records are fetched by the tests.

Tests cover flat rendering, all detail columns, account subtotals, balance mode,
journal links, API filters, bounded scheduling, multiple pages, caching, retries,
cancellation and duplicate entry identities.
