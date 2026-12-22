import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('financial period CRUD/actions and all affected transaction writes honor date resolution', async () => {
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
    for (const [save, dateField, periodField] of [
      [entries.createJournalEntry, 'entryDate', 'financialPeriodID'],
      [
        (body) => entries.updateJournalEntry({ id: 7, ...body }),
        'entryDate',
        'financialPeriodID',
      ],
      [invoices.createInvoice, 'invoiceDate', 'financialPeriodID'],
      [
        (body) => invoices.updateInvoice({ id: 7, ...body }),
        'invoiceDate',
        'financialPeriodID',
      ],
      [invoices.createBatchInvoice, 'date', 'financialPeriod'],
      [cash.createCashTransaction, 'transactionDate', 'financialPeriodID'],
    ]) {
      const oldLength = requests.length;
      await save({
        [dateField]: '2027-03-15T00:00:00',
        financialPeriodID: 999,
        financialPeriodId: 998,
        financialPeriod: 997,
      });
      const sent = requests.slice(oldLength);
      assert.equal(sent.length, 2);
      assert.equal(sent[0].url, '/financial-periods/resolve');
      assert.deepEqual(sent[0].params, { date: '2027-03-15' });
      const body = JSON.parse(sent[1].data);
      assert.equal(body[periodField], 4);
      for (const field of [
        'financialPeriodID',
        'financialPeriodId',
        'financialPeriod',
      ])
        if (field !== periodField)
          assert.equal(Object.hasOwn(body, field), false);
      selectedPeriod = {
        financialPeriodID: 5,
        isActive: true,
        isClosed: false,
      };
      await save({ [dateField]: '2027-04-01T00:00:00' });
      assert.equal(JSON.parse(requests.at(-1).data)[periodField], 5);
      selectedPeriod = { financialPeriodID: 4, isClosed: true };
      const beforeRejected = requests.length;
      await assert.rejects(save({ [dateField]: '2027-03-15' }), /مقفلة/);
      assert.equal(requests.length, beforeRejected + 1);
      assert.equal(requests.at(-1).url, '/financial-periods/resolve');
      selectedPeriod = {
        financialPeriodID: 4,
        isActive: true,
        isClosed: false,
      };
    }
    const count = requests.length;
    await assert.rejects(
      api.withResolvedFinancialPeriod({ entryDate: '2027-02-30' }, 'entryDate')
    );
    assert.equal(requests.length, count);
    selectedPeriod = { success: false, message: 'تعذر التحديد' };
    await assert.rejects(
      api.resolveFinancialPeriod('2027-03-15'),
      /تعذر التحديد/
    );
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
