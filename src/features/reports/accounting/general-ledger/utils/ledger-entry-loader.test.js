import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createLedgerEntryLoader,
  ledgerPageInfo,
} from './ledger-entry-loader.js';
const row = (id, detail) => ({
  accountID: Number(id),
  journalEntryDetailID: detail,
  debitAmount: detail,
});
const tick = () => new Promise((resolve) => setImmediate(resolve));
const until = async (predicate) => {
  for (let i = 0; i < 100; i++) {
    if (predicate()) return;
    await tick();
  }
  assert.fail('loader did not settle');
};
const groups = { 1: [row(1, 11)], 2: [row(2, 21)], 3: [row(3, 31)] };
const readEntries = (result) => result.items ?? result;
test('cards start collapsed, expansion loads all pages fairly with bounded concurrency, and collapse preserves cache', async () => {
  let active = 0,
    max = 0;
  const calls = [];
  const loader = createLedgerEntryLoader({
    groups,
    response: { totalPages: 3 },
    readEntries,
    pageSize: 1,
    loadPage: async (id, page) => {
      calls.push([id, page]);
      active++;
      max = Math.max(max, active);
      await tick();
      active--;
      return {
        items: [row(id, Number(id) * 10 + page)],
        totalPages: 3,
        totalCount: 3,
        pageSize: 1,
      };
    },
  });
  assert.equal(calls.length, 0);
  assert.ok(
    Object.values(loader.getSnapshot().accounts).every((a) => !a.expanded)
  );
  loader.expandAll();
  await until(() =>
    Object.values(loader.getSnapshot().accounts).every(
      (a) => a.complete && !a.loading
    )
  );
  assert.equal(max, 2);
  assert.equal(calls.length, 9);
  assert.deepEqual(
    calls.slice(0, 3).map(([id]) => id),
    ['1', '2', '3']
  );
  for (const state of Object.values(loader.getSnapshot().accounts)) {
    assert.equal(state.entries.length, 3);
    assert.equal(state.total, 3);
  }
  loader.collapseAll();
  assert.ok(
    Object.values(loader.getSnapshot().accounts).every((a) => !a.expanded)
  );
  loader.expandAll();
  await tick();
  assert.equal(calls.length, 9);
  assert.equal(groups[1].length, 1);
  loader.pause();
});
test('single account expansion does not fetch other accounts; collapse stops additional pages and resumes at the next page', async () => {
  const calls = [],
    resolvers = [];
  const loader = createLedgerEntryLoader({
    groups,
    response: { totalPages: 3 },
    readEntries,
    pageSize: 1,
    loadPage: (id, page) => {
      calls.push([id, page]);
      return new Promise((resolve) => resolvers.push(resolve));
    },
  });
  loader.expand('1');
  await tick();
  assert.deepEqual(calls, [['1', 1]]);
  loader.collapseAll();
  resolvers.shift()({ items: [row(1, 11)], totalPages: 3 });
  await tick();
  await tick();
  assert.equal(calls.length, 1);
  assert.equal(loader.getSnapshot().accounts[1].pages, 1);
  loader.expand('1');
  await tick();
  assert.deepEqual(calls.at(-1), ['1', 2]);
  resolvers.shift()({ items: [row(1, 12)], totalPages: 3 });
  await tick();
  await tick();
  assert.deepEqual(calls.at(-1), ['1', 3]);
  resolvers.shift()({ items: [row(1, 13)], totalPages: 3 });
  await until(() => loader.getSnapshot().accounts[1].complete);
  assert.equal(loader.getSnapshot().accounts[1].entries.length, 3);
  assert.equal(loader.getSnapshot().accounts[2].pages, 0);
  loader.pause();
});
test('failed pages retry without discarding prior rows, and repeated pages never loop indefinitely', async () => {
  let fail = true;
  const calls = [];
  const loader = createLedgerEntryLoader({
    groups: { 1: groups[1] },
    response: { totalPages: 2 },
    readEntries,
    pageSize: 1,
    loadPage: async (id, page) => {
      calls.push(page);
      if (page === 2 && fail) throw new Error('network failed');
      return { items: [row(id, 10 + page)], totalPages: 2 };
    },
  });
  loader.expandAll();
  await until(() => loader.getSnapshot().accounts[1].error);
  assert.equal(loader.getSnapshot().accounts[1].entries.length, 1);
  fail = false;
  loader.retry('1');
  await until(() => loader.getSnapshot().accounts[1].complete);
  assert.deepEqual(calls, [1, 2, 2]);
  assert.equal(loader.getSnapshot().accounts[1].entries.length, 2);
  loader.pause();
  let count = 0;
  const repeated = createLedgerEntryLoader({
    groups: { 1: groups[1] },
    response: { hasNextPage: true },
    readEntries,
    pageSize: 1,
    loadPage: async () => {
      count++;
      return { items: [row(1, 11)], hasNextPage: true };
    },
  });
  repeated.expandAll();
  await until(() => repeated.getSnapshot().accounts[1].error);
  assert.equal(count, 2);
  assert.match(repeated.getSnapshot().accounts[1].error.message, /كرر الخادم/);
  repeated.pause();
});
test('unpaginated arrays reuse existing entries without requests; server totals and per-account metadata drive pagination', async () => {
  const loader = createLedgerEntryLoader({
    groups,
    response: Object.values(groups).flat(),
    readEntries,
    loadPage: () => assert.fail('all entries already loaded'),
  });
  loader.expandAll();
  await tick();
  assert.equal(loader.getSnapshot().accounts[1].complete, true);
  loader.pause();
  assert.equal(ledgerPageInfo({ totalCount: 3 }, 1, 100, 2).hasNext, true);
  assert.equal(
    ledgerPageInfo({ totalCount: 3 }, 2, 100, 1, true, 3).hasNext,
    false
  );
  const nested = createLedgerEntryLoader({
    groups: { 1: groups[1] },
    response: {
      accounts: [{ accountID: 1, totalCount: 2, entries: groups[1] }],
    },
    readEntries,
    loadPage: async () => ({ items: [row(1, 11), row(1, 12)], totalCount: 2 }),
  });
  assert.equal(nested.getSnapshot().accounts[1].total, 2);
  nested.expandAll();
  await until(() => nested.getSnapshot().accounts[1].complete);
  assert.equal(nested.getSnapshot().accounts[1].entries.length, 2);
  nested.pause();
});
test('overlapping stable detail identities are deduplicated; another account and late canceled results are rejected', async () => {
  const loader = createLedgerEntryLoader({
    groups: { 1: groups[1] },
    response: { hasNextPage: true },
    readEntries,
    loadPage: async (id, page) =>
      page === 1
        ? { items: [row(1, 11)], hasNextPage: true }
        : { items: [row(1, 11), row(1, 12)], hasNextPage: false },
  });
  loader.expandAll();
  await until(() => loader.getSnapshot().accounts[1].complete);
  assert.equal(loader.getSnapshot().accounts[1].entries.length, 2);
  loader.pause();
  const wrong = createLedgerEntryLoader({
    groups: { 1: groups[1] },
    response: { hasNextPage: true },
    readEntries,
    loadPage: async () => ({ items: [row(2, 1)] }),
  });
  wrong.expandAll();
  await until(() => wrong.getSnapshot().accounts[1].error);
  assert.equal(wrong.getSnapshot().accounts[1].entries[0].accountID, 1);
  wrong.pause();
  let resolve;
  let signal;
  const stopped = createLedgerEntryLoader({
    groups: { 1: groups[1] },
    response: { hasNextPage: true },
    readEntries,
    loadPage: (_id, _page, _size, s) => {
      signal = s;
      return new Promise((done) => {
        resolve = done;
      });
    },
  });
  stopped.expandAll();
  await tick();
  stopped.pause();
  assert.equal(signal.aborted, true);
  resolve({ items: [row(1, 999)], hasNextPage: false });
  await tick();
  await tick();
  assert.equal(
    stopped.getSnapshot().accounts[1].entries[0].journalEntryDetailID,
    11
  );
});
