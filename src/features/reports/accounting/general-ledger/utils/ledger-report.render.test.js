import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
test('ledger cards default to closed with global and account controls and do not render hidden entry tables', async () => {
  const prior = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    optimizeDeps: { noDiscovery: true, entries: [] },
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const { default: Table } = await server.ssrLoadModule(
      '/src/features/reports/accounting/general-ledger/components/general-ledger-table.jsx'
    );
    const { getGeneralLedgerEntries } = await server.ssrLoadModule(
      '/src/features/reports/accounting/general-ledger/utils/general-ledger-filters.utils.js'
    );
    const { getGeneralLedger } = await server.ssrLoadModule(
      '/src/features/reports/accounting/general-ledger/api/general-ledger.api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data: { items: [], totalCount: 0 },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const data = [
      {
        accountID: 1,
        accountNameAr: 'حساب أول',
        debitAmount: 70,
        creditAmount: 20,
        runningBalance: 50,
        descriptionAr: 'Hidden entry description',
      },
      {
        accountID: 2,
        accountNameAr: 'حساب ثان',
        debitAmount: 15,
        creditAmount: 5,
        runningBalance: 10,
      },
    ];
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(Table, {
          data,
          response: data,
          queryParams: { fromDate: '2027-01-01', customerId: 3 },
          loading: false,
        })
      )
    );
    assert.match(html, /عرض كل القيود/);
    assert.match(html, /عرض كل قيود الحساب/);
    assert.match(html, /عدد القيود:/);
    assert.match(html, /حساب أول/);
    assert.match(html, /حساب ثان/);
    assert.doesNotMatch(
      html,
      /aria-expanded="true"|طي الكل|Hidden entry description|<table/
    );
    assert.equal(requests.length, 0);
    const params = {
      fromDate: '2027-01-01',
      toDate: '2027-12-31',
      customerId: 3,
      customerPolicyID: 8,
      costCenterId: 4,
      financialPeriodId: 9,
      currencyId: 2,
      sourceType: 'Manual',
      viewMode: 'Statement',
      accountId: '1',
      pageNumber: 2,
      pageSize: 100,
    };
    const controller = new AbortController();
    await getGeneralLedger(params, controller.signal);
    assert.deepEqual(requests.at(-1).params, params);
    assert.ok(requests.at(-1).signal);
    assert.equal(requests.at(-1).url, '/general-ledger/report');
    assert.equal(
      getGeneralLedgerEntries(
        { items: [{ debitAmount: 5 }] },
        { accountID: 1 }
      )[0].accountID,
      1
    );
    assert.equal(
      getGeneralLedgerEntries(
        { items: [{ accountId: 2, debitAmount: 5 }] },
        { accountID: 1 }
      )[0].accountID,
      2
    );
  } finally {
    await server.close();
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  }
});
