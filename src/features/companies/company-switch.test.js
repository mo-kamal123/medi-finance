import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import {
  switchableCompanies,
  validateCompanySwitch,
} from './companies.utils.js';

test('switch choices contain only active companies other than the current company', () => {
  const companies = [
    { companyID: 1, isActive: true },
    { companyID: 2, isActive: true },
    { companyID: 3, isActive: false },
    { companyID: 4 },
    { companyID: -1, isActive: true },
  ];
  assert.deepEqual(switchableCompanies(companies, 1), [companies[1]]);
  const valid = {
    token: 'company-two-session',
    company: { companyID: 2, nameAr: 'KHUSM', nameEn: null },
  };
  assert.equal(validateCompanySwitch(valid, 2), valid);
  for (const response of [
    {},
    { ...valid, token: '' },
    { ...valid, token: 'bad token' },
    { ...valid, company: { companyID: 1 } },
    { ...valid, company: { companyID: 2, isActive: false } },
  ])
    assert.throws(() => validateCompanySwitch(response, 2));
});

test('switching uses the current bearer, replaces the session, clears cached records, and supports switching back', async () => {
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  const storage = new Map([
    ['token', 'company-one-session'],
    ['user', JSON.stringify({ firstName: 'Admin' })],
  ]);
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  const redirects = [];
  globalThis.window = {
    location: { pathname: '/', replace: (path) => redirects.push(path) },
  };
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, entries: [] },
    server: { middlewareMode: true, hmr: false },
  });
  let unsubscribe;
  const clients = [];
  try {
    const { switchCompany, getCurrentCompany } = await server.ssrLoadModule(
      '/src/features/companies/companies.api.js'
    );
    const { applyCompanySwitch } = await server.ssrLoadModule(
      '/src/features/companies/company-switch-session.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const { store } = await server.ssrLoadModule('/src/app/store/store.js');
    const { setCredentials } = await server.ssrLoadModule(
      '/src/features/auth/store/auth-slice.js'
    );
    const { createQueryClient } = await server.ssrLoadModule(
      '/src/app/api/queryClient.js'
    );
    const { subscribeToToasts } = await server.ssrLoadModule(
      '/src/shared/lib/toast.js'
    );
    const notifications = [];
    unsubscribe = subscribeToToasts((value) => notifications.push(value));
    const calls = [];
    axiosInstance.defaults.adapter = async (config) => {
      calls.push(config);
      const id = config.url.includes('/2/') ? 2 : 1;
      const data = config.url.endsWith('/switch')
        ? {
            token:
              id === 2 ? 'company-two-session' : 'returned-company-one-session',
            company: { companyID: id, nameAr: id === 2 ? 'KHUSM' : 'Medi' },
          }
        : { companyID: 2, nameAr: 'KHUSM' };
      return { data, status: 200, statusText: 'OK', headers: {}, config };
    };
    const first = createQueryClient();
    clients.push(first);
    first.setQueryData(['invoices'], [{ invoiceID: 55 }]);
    const paths = [];
    const response = await switchCompany(2);
    assert.equal(calls[0].url, '/companies/2/switch');
    assert.equal(calls[0].method, 'post');
    assert.equal(calls[0].headers.Authorization, 'Bearer company-one-session');
    assert.equal(calls[0].data, undefined);
    await applyCompanySwitch(response, {
      previousToken: 'company-one-session',
      queryClient: first,
      navigate: (...args) => paths.push(args),
    });
    assert.equal(storage.get('token'), 'company-two-session');
    assert.equal(store.getState().auth.token, 'company-two-session');
    assert.equal(store.getState().auth.user.firstName, 'Admin');
    assert.equal(first.getQueryData(['invoices']), undefined);
    assert.deepEqual(paths, [['/', { replace: true }]]);
    await getCurrentCompany();
    assert.equal(
      calls.at(-1).headers.Authorization,
      'Bearer company-two-session'
    );
    const second = createQueryClient();
    clients.push(second);
    const back = await switchCompany(1);
    assert.equal(calls.at(-1).url, '/companies/1/switch');
    assert.equal(
      calls.at(-1).headers.Authorization,
      'Bearer company-two-session'
    );
    await applyCompanySwitch(back, {
      previousToken: 'company-two-session',
      queryClient: second,
      navigate: () => {},
    });
    const current = 'returned-company-one-session';
    assert.equal(storage.get('token'), current);
    await assert.rejects(
      applyCompanySwitch(response, {
        previousToken: 'company-one-session',
        queryClient: second,
        navigate: () => assert.fail('stale response must not navigate'),
      })
    );
    await assert.rejects(
      applyCompanySwitch(
        { token: current, company: { companyID: 1 } },
        { previousToken: current, queryClient: second, navigate: () => {} }
      )
    );
    for (const id of [null, 0, -1, 'abc', 1.5])
      await assert.rejects(switchCompany(id));
    axiosInstance.defaults.adapter = async (config) => ({
      data: { token: 'broken-response', company: { companyID: 3 } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    await assert.rejects(switchCompany(2));
    assert.equal(storage.get('token'), current);
    for (const status of [401, 403]) {
      axiosInstance.defaults.adapter = async (config) => {
        config.headers.Authorization = 'Bearer company-one-session';
        throw Object.assign(new Error('late failure'), {
          config,
          response: { status, data: {} },
        });
      };
      await assert.rejects(axiosInstance.get('/invoices'));
      assert.equal(storage.get('token'), current);
      assert.equal(store.getState().auth.token, current);
      assert.equal(notifications.length, 0);
      assert.equal(redirects.length, 0);
    }
    await assert.rejects(
      applyCompanySwitch(response, {
        previousToken: current,
        queryClient: {
          cancelQueries: async () => {
            storage.set('token', 'newer-login');
            store.dispatch(
              setCredentials({
                token: 'newer-login',
                user: { firstName: 'New' },
              })
            );
          },
        },
        navigate: () => assert.fail('new login must survive'),
      })
    );
    assert.equal(storage.get('token'), 'newer-login');
  } finally {
    unsubscribe?.();
    clients.forEach((client) => client.clear());
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
