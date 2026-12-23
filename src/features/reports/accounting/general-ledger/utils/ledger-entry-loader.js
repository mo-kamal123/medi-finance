const unwrap = (value) => (value?.data != null ? unwrap(value.data) : value);
const idOf = (value) =>
  value?.accountID ?? value?.accountId ?? value?.AccountID;
export const ledgerPageInfo = (
  response,
  page = 1,
  pageSize = 100,
  rowCount = 0,
  probe = false,
  loadedCount = page * rowCount
) => {
  const payload = unwrap(response);
  const sources = [
    response?.pagination,
    response?.data?.pagination,
    payload?.pagination,
    response?.data,
    response,
    payload,
  ];
  const read = (key) =>
    sources.map((value) => value?.[key]).find((value) => value != null);
  const total = read('totalCount'),
    pages = read('totalPages'),
    next = read('hasNextPage');
  const size = Number(read('pageSize')) || pageSize;
  return {
    total:
      total != null && Number.isFinite(Number(total))
        ? Number(total)
        : undefined,
    paginated: typeof next === 'boolean' || pages != null || total != null,
    hasNext:
      typeof next === 'boolean'
        ? next
        : pages != null
          ? page < Number(pages)
          : total != null
            ? loadedCount < Number(total)
            : probe && rowCount >= size,
  };
};
export const ledgerAccountMetadata = (response, accountID) => {
  const visit = (value) => {
    if (!value || typeof value !== 'object') return null;
    if (
      !Array.isArray(value) &&
      String(idOf(value)) === String(accountID) &&
      ['entries', 'transactions', 'items'].some((key) =>
        Array.isArray(value[key])
      )
    )
      return value;
    for (const child of Array.isArray(value) ? value : Object.values(value)) {
      if (child && typeof child === 'object') {
        const match = visit(child);
        if (match) return match;
      }
    }
    return null;
  };
  return visit(response);
};
const detailID = (row) =>
  row.generalLedgerEntryID ??
  row.generalLedgerID ??
  row.journalEntryDetailID ??
  row.journalEntryDetailId ??
  row.entryDetailID ??
  row.entryDetailId ??
  row.transactionID ??
  row.transactionId;
const pageFingerprint = (rows) =>
  JSON.stringify(
    rows.map((row) =>
      Object.fromEntries(
        Object.entries(row)
          .filter(
            ([key]) =>
              ![
                'pageNumber',
                'pageSize',
                'totalCount',
                'totalPages',
                'hasNextPage',
                'pagination',
              ].includes(key)
          )
          .sort(([a], [b]) => a.localeCompare(b))
      )
    )
  );
export const createLedgerEntryLoader = ({
  groups,
  response,
  loadPage,
  readEntries,
  pageSize = 100,
  concurrency = 2,
  scopedAccountId,
}) => {
  const listeners = new Set(),
    queue = [],
    queued = new Set(),
    running = new Map();
  let active = true;
  let snapshot = {
    accounts: Object.fromEntries(
      Object.entries(groups).map(([id, entries]) => {
        const metadata = ledgerAccountMetadata(response, id);
        const ownInfo = metadata
          ? ledgerPageInfo(metadata, 1, pageSize, entries.length)
          : null;
        const globalInfo = ledgerPageInfo(
          response,
          1,
          pageSize,
          Object.values(groups).reduce((count, rows) => count + rows.length, 0)
        );
        const needsFetch = ownInfo?.paginated
          ? ownInfo.hasNext
          : globalInfo.hasNext;
        const total =
          metadata?.entryCount ??
          metadata?.entriesCount ??
          ownInfo?.total ??
          (String(scopedAccountId) === id ? globalInfo.total : undefined);
        return [
          id,
          {
            entries,
            expanded: false,
            loading: false,
            complete:
              !needsFetch && !(total != null && Number(total) > entries.length),
            nextPage: 1,
            pages: 0,
            total,
            error: null,
            fingerprints: [],
          },
        ];
      })
    ),
  };
  const emit = () => listeners.forEach((listener) => listener());
  const update = (id, patch) => {
    snapshot = {
      accounts: {
        ...snapshot.accounts,
        [id]: { ...snapshot.accounts[id], ...patch },
      },
    };
    emit();
  };
  const enqueue = (id) => {
    const state = snapshot.accounts[id];
    if (
      state?.expanded &&
      !state.complete &&
      !state.error &&
      !queued.has(id) &&
      !running.has(id)
    ) {
      queued.add(id);
      queue.push(id);
    }
  };
  const pump = () => {
    if (!active) return;
    while (running.size < concurrency && queue.length) {
      const id = queue.shift();
      queued.delete(id);
      const state = snapshot.accounts[id];
      if (!state?.expanded || state.complete || state.error || running.has(id))
        continue;
      const controller = new AbortController();
      running.set(id, controller);
      update(id, { loading: true });
      Promise.resolve()
        .then(() => loadPage(id, state.nextPage, pageSize, controller.signal))
        .then((result) => {
          if (controller.signal.aborted || !active) return;
          const rows = readEntries(result, id);
          if (rows.some((row) => String(idOf(row)) !== String(id)))
            throw new Error(
              'أعاد الخادم قيودًا لحساب مختلف؛ تعذر إكمال التحميل'
            );
          const previous = state.pages === 0 ? [] : state.entries;
          const info = ledgerPageInfo(
            ledgerAccountMetadata(result, id) ?? result,
            state.nextPage,
            pageSize,
            rows.length,
            !Array.isArray(unwrap(result)),
            previous.length + rows.length
          );
          const fingerprint = pageFingerprint(rows);
          if (rows.length && state.fingerprints.includes(fingerprint))
            throw new Error(
              'كرر الخادم صفحة القيود نفسها. تعذر تأكيد تحميل كل القيود.'
            );
          if (!rows.length && info.hasNext)
            throw new Error('صفحة القيود فارغة رغم وجود صفحات أخرى من الخادم');
          const ids = new Set(
            previous
              .map(detailID)
              .filter((value) => value != null)
              .map(String)
          );
          const extra = rows.filter((row) => {
            const key = detailID(row);
            if (key == null) return true;
            if (ids.has(String(key))) return false;
            ids.add(String(key));
            return true;
          });
          update(id, {
            entries: [...previous, ...extra],
            total: info.total ?? state.total,
            complete: !info.hasNext,
            nextPage: state.nextPage + 1,
            pages: state.pages + 1,
            fingerprints: [...state.fingerprints, fingerprint],
            error: null,
          });
        })
        .catch((error) => {
          if (!controller.signal.aborted && active) update(id, { error });
        })
        .finally(() => {
          running.delete(id);
          update(id, { loading: false });
          enqueue(id);
          pump();
        });
    }
  };
  const setExpanded = (id, expanded) => {
    if (!snapshot.accounts[id]) return;
    update(id, { expanded });
    if (expanded) enqueue(id);
    pump();
  };
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    expand: (id) => setExpanded(String(id), true),
    collapse: (id) => setExpanded(String(id), false),
    expandAll: () => {
      for (const id of Object.keys(snapshot.accounts)) {
        update(id, { expanded: true });
        enqueue(id);
      }
      pump();
    },
    collapseAll: () => {
      for (const id of Object.keys(snapshot.accounts))
        update(id, { expanded: false });
      queue.length = 0;
      queued.clear();
    },
    retry: (id) => {
      id = String(id);
      update(id, { error: null });
      enqueue(id);
      pump();
    },
    resume: () => {
      active = true;
      for (const id of Object.keys(snapshot.accounts)) enqueue(id);
      pump();
    },
    pause: () => {
      active = false;
      queue.length = 0;
      queued.clear();
      for (const controller of running.values()) controller.abort();
    },
  };
};
