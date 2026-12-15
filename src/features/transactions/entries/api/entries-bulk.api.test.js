import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('bulk posting uses one JSON POST and propagates HTTP and application errors', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({ configFile: false, server: { middlewareMode: true } });
  try {
    const { postBulkJournalEntries } = await server.ssrLoadModule('/src/features/transactions/entries/api/entries.api.js');
    const { axiosInstance } = await server.ssrLoadModule('/src/app/api/axiosInstance.js');
    const requests = [];
    let response = { success: true, message: 'Done' };
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return { data: response, status: 200, statusText: 'OK', headers: {}, config };
    };
    const payload = {
      journalEntryIds: [12, 15], financialPeriodID: 8,
      fromDate: '2026-12-01T00:00:00', toDate: '2026-12-15T23:59:59.999',
    };
    assert.deepEqual(await postBulkJournalEntries(payload), response);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].method, 'post');
    assert.equal(requests[0].url, '/journal-entries/post-bulk');
    assert.deepEqual(JSON.parse(requests[0].data), payload);
    assert.equal(requests[0].params, undefined);

    response = { success: false, message: 'Period closed' };
    await assert.rejects(postBulkJournalEntries(payload), /Period closed/);
    axiosInstance.defaults.adapter = async () => { throw new Error('Network failure'); };
    await assert.rejects(postBulkJournalEntries(payload), /Network failure/);
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
