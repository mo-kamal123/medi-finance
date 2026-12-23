import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { buildClosePayload } from './financial-closings.utils.js';

const values = {
  financialPeriodID: '4',
  nextFinancialPeriodID: '5',
  closureType: 'Monthly',
  fromDate: '2026-12-01',
  toDate: '2026-12-31',
  reason: ' Monthly close ',
};
const periods = [
  { financialPeriodID: 4, startDate: '2026-01-01', endDate: '2026-12-31' },
  { financialPeriodID: 5, startDate: '2027-01-01', endDate: '2027-12-31' },
];

test('monthly/period closing requires a distinct, open next period from the catalog', () => {
  for (const nextFinancialPeriodID of ['', 'invalid', 0, 4, 99]) {
    assert.throws(() =>
      buildClosePayload({ ...values, nextFinancialPeriodID }, periods)
    );
  }
  assert.throws(() =>
    buildClosePayload(values, [periods[0], { ...periods[1], isClosed: true }])
  );
  assert.equal(buildClosePayload(values, periods).nextFinancialPeriodID, 5);
});

test('monthly and period closing POST both selected period IDs as numbers', async () => {
  const previousStorage = globalThis.localStorage;
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
  });
  try {
    globalThis.localStorage = { getItem: () => null };
    const api = await server.ssrLoadModule(
      '/src/features/accounting/financial-closings/financial-closings.api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };
    for (const closureType of ['Monthly', 'Period']) {
      const reviewed = buildClosePayload({ ...values, closureType }, periods);
      await api.closeFinancialPeriod(reviewed);
      const request = requests.at(-1);
      assert.equal(request.method, 'post');
      assert.equal(request.url, '/financial-closings/close');
      assert.deepEqual(JSON.parse(request.data), {
        financialPeriodID: 4,
        nextFinancialPeriodID: 5,
        fromDate: '2026-12-01T00:00:00',
        toDate: '2026-12-31T00:00:00',
        closureType,
        reason: 'Monthly close',
      });
    }
    const sentCount = requests.length;
    await assert.rejects(
      api.closeFinancialPeriod({ ...values, nextFinancialPeriodID: '' })
    );
    assert.equal(requests.length, sentCount);
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
