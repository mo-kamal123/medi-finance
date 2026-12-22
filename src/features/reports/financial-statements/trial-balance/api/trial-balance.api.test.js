import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('trial balance sends optional level bounds to the report and Excel endpoints', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
  });

  try {
    const base =
      '/src/features/reports/financial-statements/trial-balance/api/';
    const api = await server.ssrLoadModule(`${base}trial-balance.api.js`);
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    const report = {
      accounts: [{ accountID: 4, aggregatedDebit: 120, aggregatedCredit: 30 }],
      totalAggregatedDebit: 120,
      totalAggregatedCredit: 30,
    };
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data: report,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    for (const bounds of [
      { fromLevel: 4, toLevel: '' },
      { fromLevel: '', toLevel: 5 },
      { fromLevel: 4, toLevel: 6 },
    ]) {
      const params = {
        ...bounds,
        fromDate: '2026-01-01',
        financialPeriodId: 'period-1',
      };
      assert.deepEqual(await api.getTrialBalanceRoots(params), report);
      await api.getTrialBalanceExportExcel(params);
      const [reportRequest, exportRequest] = requests.splice(0);
      assert.equal(reportRequest.url, '/reports/trial-balance');
      assert.equal(exportRequest.url, '/reports/trial-balance/export-excel');
      assert.equal(exportRequest.responseType, 'blob');
      for (const request of [reportRequest, exportRequest]) {
        assert.equal(request.method, 'get');
        assert.equal(request.params.fromDate, '2026-01-01');
        assert.equal(request.params.financialPeriodId, 'period-1');
        assert.equal(request.params.includeOpeningBalance, true);
        for (const key of ['fromLevel', 'toLevel']) {
          if (bounds[key]) assert.equal(request.params[key], bounds[key]);
          else assert.equal(Object.hasOwn(request.params, key), false);
        }
      }
    }

    await api.getTrialBalanceRoots({ fromLevel: '', toLevel: '' });
    await api.getTrialBalanceChildren(4);
    assert.equal(requests[0].url, '/reports/trial-balance/roots');
    assert.equal(requests[1].url, '/reports/trial-balance/4/children');
    assert.equal(Object.hasOwn(requests[0].params, 'fromLevel'), false);
    assert.equal(Object.hasOwn(requests[0].params, 'toLevel'), false);
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

test('detailed drill-down uses account and customer query parameters and preserves filters', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
  });
  try {
    const api = await server.ssrLoadModule(
      '/src/features/reports/financial-statements/trial-balance/api/trial-balance.api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    let response = {
      data: {
        children: [
          {
            nodeType: 'Customer',
            customerId: 15,
            nameAr: 'عميل',
            periodDebit: 120,
          },
          {
            nodeType: 'Customer',
            customerId: 16,
            nameAr: 'عميل آخر',
            periodDebit: 30,
          },
        ],
      },
    };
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
    const filters = {
      fromDate: '2026-01-01',
      toDate: '2026-12-22',
      financialPeriodId: 3,
      costCenterId: 4,
      postedOnly: false,
    };
    const customers = await api.getDetailedTrialBalanceChildren(
      {
        accountID: 120201010000,
        nodeType: 'Account',
        nodeKey: 'Account:120201010000',
      },
      filters
    );
    assert.equal(customers.length, 2);
    assert.equal(customers[0].periodDebit, 120);
    response = [{ nameAr: 'تفاصيل', openingDebit: 10 }];
    const details = await api.getDetailedTrialBalanceChildren(
      customers[0],
      filters
    );
    assert.equal(details[0].openingDebit, 10);
    assert.equal(details[0].hasChildren, false);
    for (const request of requests) {
      assert.equal(request.url, '/reports/trial-balance/detailed/children');
      assert.equal(request.method, 'get');
      for (const [key, value] of Object.entries(filters))
        assert.equal(request.params[key], value);
      assert.equal(request.params.accountId, 120201010000);
    }
    assert.equal(requests[0].params.nodeType, 'Account');
    assert.equal(Object.hasOwn(requests[0].params, 'customerId'), false);
    assert.equal(requests[1].params.nodeType, 'Customer');
    assert.equal(requests[1].params.customerId, 15);
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
