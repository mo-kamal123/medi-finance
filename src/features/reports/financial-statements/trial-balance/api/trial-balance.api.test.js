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
    const base = '/src/features/reports/financial-statements/trial-balance/api/';
    const api = await server.ssrLoadModule(`${base}trial-balance.api.js`);
    const { axiosInstance } = await server.ssrLoadModule('/src/app/api/axiosInstance.js');
    const requests = [];
    const report = {
      accounts: [{ accountID: 4, aggregatedDebit: 120, aggregatedCredit: 30 }],
      totalAggregatedDebit: 120,
      totalAggregatedCredit: 30,
    };
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return { data: report, status: 200, statusText: 'OK', headers: {}, config };
    };

    for (const bounds of [
      { fromLevel: 4, toLevel: '' },
      { fromLevel: '', toLevel: 5 },
      { fromLevel: 4, toLevel: 6 },
    ]) {
      const params = { ...bounds, fromDate: '2026-01-01', financialPeriodId: 'period-1' };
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
