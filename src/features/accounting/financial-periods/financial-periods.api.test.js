import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('period administration keeps its contracts while transaction writes leave assignment to the backend', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const api = await server.ssrLoadModule(
      '/src/features/accounting/financial-periods/financial-periods.api.js'
    );
    const entries = await server.ssrLoadModule(
      '/src/features/transactions/entries/api/entries.api.js'
    );
    const invoices = await server.ssrLoadModule(
      '/src/features/transactions/invoices/shared/api/invoices-api.js'
    );
    const cash = await server.ssrLoadModule(
      '/src/features/transactions/cash-transactions/api/cash-transactions.api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    let selectedPeriod = {
      financialPeriodID: 4,
      nameAr: 'مارس',
      isActive: true,
      isClosed: false,
    };
    let response = { data: [{ financialPeriodID: 4 }] };
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data:
          config.url === '/financial-periods/resolve'
            ? { data: selectedPeriod }
            : response,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    assert.equal((await api.getFinancialPeriods('مارس')).length, 1);
    assert.deepEqual(requests.at(-1).params, { searchName: 'مارس' });
    response = { data: { financialPeriodID: 4, nameAr: 'مارس' } };
    await api.getFinancialPeriod(4);
    assert.equal(requests.at(-1).url, '/financial-periods/4');
    const payload = {
      nameAr: 'مارس',
      nameEn: 'March',
      periodType: 'Monthly',
      startDate: '2027-03-01T00:00:00',
      endDate: '2027-03-31T00:00:00',
      isActive: true,
    };
    await api.saveFinancialPeriod({ payload });
    assert.equal(requests.at(-1).method, 'post');
    assert.equal(requests.at(-1).url, '/financial-periods');
    await api.saveFinancialPeriod({ id: 4, payload });
    assert.equal(requests.at(-1).method, 'put');
    assert.deepEqual(JSON.parse(requests.at(-1).data), payload);
    for (const action of ['close', 'reopen']) {
      await api.changeFinancialPeriodState({ id: 4, action });
      assert.equal(requests.at(-1).url, `/financial-periods/4/${action}`);
      assert.equal(requests.at(-1).method, 'post');
    }
    await assert.rejects(api.saveFinancialPeriod({ id: 0, payload }));
    await assert.rejects(api.getFinancialPeriod(undefined));
    await assert.rejects(
      api.changeFinancialPeriodState({ id: 4, action: 'delete' })
    );
    response = {};
    for (const [save, dateField] of [
      [entries.createJournalEntry, 'entryDate'],
      [(body) => entries.updateJournalEntry({ id: 7, ...body }), 'entryDate'],
      [invoices.createInvoice, 'invoiceDate'],
      [(body) => invoices.updateInvoice({ id: 7, ...body }), 'invoiceDate'],
      [invoices.createBatchInvoice, 'date'],
      [cash.createCashTransaction, 'transactionDate'],
      [
        (body) => cash.updateCashTransaction({ id: 7, ...body }),
        'transactionDate',
      ],
    ]) {
      const oldLength = requests.length;
      const date = '2027-03-15T00:00:00';
      await save({
        [dateField]: date,
        financialPeriodID: 999,
        financialPeriodId: 998,
        financialPeriod: 997,
        FinancialPeriodID: 996,
      });
      const sent = requests.slice(oldLength);
      assert.equal(sent.length, 1);
      assert.notEqual(sent[0].url, '/financial-periods/resolve');
      const body = JSON.parse(sent[0].data);
      assert.equal(body[dateField], date);
      for (const field of [
        'financialPeriodID',
        'financialPeriodId',
        'financialPeriod',
        'FinancialPeriodID',
      ])
        assert.equal(Object.hasOwn(body, field), false);
    }
    // Explicit period administration can still use the supplied resolve API.
    assert.equal(
      (await api.resolveFinancialPeriod('2027-03-15')).financialPeriodID,
      4
    );
    selectedPeriod = { financialPeriodID: 4, isClosed: true };
    await assert.rejects(api.resolveFinancialPeriod('2027-03-15'), /مقفلة/);
    const count = requests.length;
    await assert.rejects(api.resolveFinancialPeriod('2027-02-30'));
    assert.equal(requests.length, count);
    selectedPeriod = { success: false, message: 'تعذر التحديد' };
    await assert.rejects(
      api.resolveFinancialPeriod('2027-03-15'),
      /تعذر التحديد/
    );
    axiosInstance.defaults.adapter = async (config) => {
      throw Object.assign(new Error('الفترة مقفلة من الخادم'), {
        config,
        response: { status: 400, data: { message: 'الفترة مقفلة من الخادم' } },
      });
    };
    await assert.rejects(
      entries.createJournalEntry({ entryDate: '2027-03-15' }),
      /مقفلة من الخادم/
    );
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
