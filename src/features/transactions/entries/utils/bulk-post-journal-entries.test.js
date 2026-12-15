import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBulkPostJournalEntriesPayload } from './bulk-post-journal-entries.js';

test('posts only selected IDs, with numeric IDs and no unrelated list filters', () => {
  assert.deepEqual(buildBulkPostJournalEntriesPayload({
    journalEntryIds: ['12', 15, 12], pageNumber: 2, status: 'Draft', journalType: 'DailyEntry',
  }), { journalEntryIds: [12, 15] });
});

test('supports period-only and date-only scopes and the exact financialPeriodID field', () => {
  assert.deepEqual(buildBulkPostJournalEntriesPayload({ financialPeriodID: '8' }), {
    journalEntryIds: [], financialPeriodID: 8,
  });
  assert.deepEqual(buildBulkPostJournalEntriesPayload({ fromDate: '2026-12-01', toDate: '2026-12-15' }), {
    journalEntryIds: [], fromDate: '2026-12-01T00:00:00', toDate: '2026-12-15T23:59:59.999',
  });
});

test('combines period and dates, including all of the final day', () => {
  assert.deepEqual(buildBulkPostJournalEntriesPayload({
    financialPeriodID: '8', fromDate: '2026-12-15', toDate: '2026-12-15',
  }), {
    journalEntryIds: [], financialPeriodID: 8,
    fromDate: '2026-12-15T00:00:00', toDate: '2026-12-15T23:59:59.999',
  });
});

test('blocks empty scopes, invalid IDs, invalid dates and reversed ranges', () => {
  for (const criteria of [
    {}, { journalEntryIds: [] }, { journalEntryIds: [0] }, { journalEntryIds: ['abc'] },
    { journalEntryIds: [1.5] }, { financialPeriodID: '-1' },
    { fromDate: '2026-02-30' }, { fromDate: 'invalid' },
    { fromDate: '2026-12-16', toDate: '2026-12-15' },
  ]) assert.throws(() => buildBulkPostJournalEntriesPayload(criteria));
});
