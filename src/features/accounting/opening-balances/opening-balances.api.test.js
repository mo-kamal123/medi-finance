import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('batch API preserves the verified routes, payload, scope and validation failures', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const api = await server.ssrLoadModule(
      '/src/features/accounting/opening-balances/opening-balances.api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    let response = { data: { items: [{ batchID: 7, status: 'Draft' }] } };
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data: response,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    assert.equal((await api.getOpeningBatches(4))[0].batchID, 7);
    assert.equal(requests.at(-1).url, '/opening-balance-batches');
    assert.equal(requests.at(-1).params.financialPeriodId, 4);
    response = { data: { batchID: 7, status: 'Draft' } };
    await api.getOpeningBatch(7);
    assert.equal(requests.at(-1).url, '/opening-balance-batches/7');
    const payload = {
      financialPeriodID: 4,
      openingDate: '2027-01-01T00:00:00',
      lines: [],
    };
    await api.createOpeningBatch(payload);
    assert.equal(requests.at(-1).method, 'post');
    assert.deepEqual(JSON.parse(requests.at(-1).data), payload);
    response = { data: { items: [{ batchID: 7 }] } };
    let before = requests.length;
    await assert.rejects(api.createOpeningSession(payload), /توجد جلسة/);
    assert.equal(requests.length, before + 1);
    assert.equal(requests.at(-1).method, 'get');
    response = { data: [] };
    before = requests.length;
    await api.createOpeningSession(payload);
    assert.equal(requests.length, before + 2);
    assert.equal(requests.at(-2).params.financialPeriodId, 4);
    assert.equal(requests.at(-1).method, 'post');
    response = {
      success: false,
      isValid: false,
      validationErrors: [
        { section: 'cash', rowNumber: 1, message: 'رصيد غير صحيح' },
      ],
    };
    assert.equal(
      (await api.runBatchAction(7, 'validate')).validationErrors[0].rowNumber,
      1
    );
    assert.equal(requests.at(-1).url, '/opening-balance-batches/7/validate');
    await assert.rejects(api.runBatchAction(7, 'approve'));
    assert.equal(requests.at(-1).url, '/opening-balance-batches/7/approve');
    const count = requests.length;
    await assert.rejects(api.runBatchAction(7, 'post'));
    assert.equal(requests.length, count);
    response = { success: true };
    await api.importBatchAging(new Blob(['sample']), 4);
    assert.equal(requests.at(-1).url, '/opening-balances/batch-aging/import');
    assert.equal(requests.at(-1).data.get('FinancialPeriodId'), '4');
    assert.ok(requests.at(-1).data.get('File'));
    assert.equal(
      requests.some(({ url }) => url.startsWith('/opening-balances/post/')),
      false
    );
    response = { success: false, message: 'مرفوض' };
    await assert.rejects(api.createOpeningBatch(payload), /مرفوض/);
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
