# Ledger and account-statement entry display

GeneralLedgerTable is shared by the general ledger and customer/supplier account
statements. Cards start closed. A toolbar immediately above the results provides
عرض كل القيود and, while any account is open, طي الكل. Each card also has
عرض كل قيود الحساب / طي قيود الحساب and a persistent entry count.

Opening a complete, unpaginated result uses the already loaded rows. For paginated
responses, expansion loads account-scoped pages from /general-ledger/report with
the original applied filters plus accountId, pageNumber and pageSize (100).
Pagination recognizes hasNextPage, totalPages and totalCount, including data and
pagination envelopes and account-level collections. Partial global pages are not
mistaken for complete account histories: account requests start at page one.

At most two account page requests run at once; accounts share a fair queue.
Loaded pages remain in the table session on individual/global collapse. Collapse
stops queuing later pages; in-flight results may finish into the cache. Reopening
resumes the next page, or uses completed entries without another request. Filter
changes remount the table and cancel old requests; late canceled responses are
ignored. Individual failures preserve loaded rows and provide a retry button.
Repeated pages or wrong-account rows produce an error rather than an endless loop
or silently reporting completeness. Stable detail IDs deduplicate overlapping
pages without conflating multiple lines of the same journal entry.

Loading/progress is visible globally and inside each open account. Collapsed
accounts do not mount their entry tables. Existing header totals/balances and
table footer values continue using the original report result; expanding entries
does not recalculate report figures or update applied filters. Counts use explicit
account totals when supplied; otherwise the loaded count is marked until complete.

Server Swagger returned HTTP 500 during this change. Paging uses the existing
report path/account filter and conventional pageNumber/pageSize parameters. The
application relies on server paging metadata; a plain array is treated as a full
unpaginated result. If the server silently truncates an array without pagination
metadata, it must publish that metadata to make completeness discoverable.
No live financial records were fetched for testing.

Node tests cover bounded/fair scheduling, multiple pages, single-account loading,
collapse/resume without refetch, retries, repeated pages, cancellation, duplicate
identities, default collapsed rendering, unchanged source rows and API filters.
