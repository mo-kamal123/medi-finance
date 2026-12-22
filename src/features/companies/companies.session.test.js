import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('403 preserves the session and shows the requested message; only 401 clears credentials', async () => {
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  const storage = new Map([
    ['token', 'test-session'],
    ['user', '{"firstName":"Test"}'],
  ]);
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    removeItem: (key) => storage.delete(key),
  };
  const navigations = [];
  globalThis.window = {
    location: { pathname: '/', replace: (path) => navigations.push(path) },
  };
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, entries: [] },
    server: { middlewareMode: true, hmr: false },
  });
  let unsubscribe;
  try {
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const { store } = await server.ssrLoadModule('/src/app/store/store.js');
    const { subscribeToToasts, getErrorMessage } = await server.ssrLoadModule(
      '/src/shared/lib/toast.js'
    );
    const notifications = [];
    unsubscribe = subscribeToToasts((notification) =>
      notifications.push(notification)
    );
    let status = 403;
    axiosInstance.defaults.adapter = async (config) => {
      throw Object.assign(new Error('Denied by server'), {
        config,
        response: {
          status,
          data: { message: 'Denied by server', detail: 'Server detail' },
        },
      });
    };
    await assert.rejects(axiosInstance.get('/companies'), (error) => {
      assert.equal(
        getErrorMessage(error),
        'ليس لديك صلاحية للوصول إلى هذه العملية'
      );
      return true;
    });
    assert.equal(storage.get('token'), 'test-session');
    assert.equal(store.getState().auth.token, 'test-session');
    assert.equal(navigations.length, 0);
    assert.equal(
      notifications.at(-1).message,
      'ليس لديك صلاحية للوصول إلى هذه العملية'
    );
    status = 401;
    await assert.rejects(axiosInstance.get('/companies/current'));
    assert.equal(storage.has('token'), false);
    assert.equal(storage.has('user'), false);
    assert.equal(store.getState().auth.token, null);
    assert.equal(store.getState().auth.user, null);
    assert.deepEqual(navigations, ['/auth?sessionExpired=1']);
    await assert.rejects(axiosInstance.get('/invoices'));
    assert.equal(navigations.length, 1);
    await assert.rejects(axiosInstance.post('/Auth/login', {}));
    assert.equal(navigations.length, 1);
  } finally {
    unsubscribe?.();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('separate authenticated session caches never reuse another company data and do not retry denials', async () => {
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, entries: [] },
    server: { middlewareMode: true, hmr: false },
  });
  const clients = [];
  try {
    const { createQueryClient } = await server.ssrLoadModule(
      '/src/app/api/queryClient.js'
    );
    const first = createQueryClient();
    const second = createQueryClient();
    clients.push(first, second);
    first.setQueryData(['companies', 'current'], {
      companyID: 1,
      nameAr: 'الشركة الأولى',
    });
    first.setQueryData(['invoices', 'list'], [{ invoiceID: 10 }]);
    assert.equal(second.getQueryData(['companies', 'current']), undefined);
    assert.equal(second.getQueryData(['invoices', 'list']), undefined);
    second.setQueryData(['companies', 'current'], {
      companyID: 2,
      nameAr: 'الشركة الثانية',
    });
    assert.equal(first.getQueryData(['companies', 'current']).companyID, 1);
    const retry = second.getDefaultOptions().queries.retry;
    assert.equal(retry(0, { response: { status: 403 } }), false);
    assert.equal(retry(0, { response: { status: 401 } }), false);
    assert.equal(retry(0, new Error('Network failure')), true);
    assert.equal(retry(1, new Error('Network failure')), false);
  } finally {
    clients.forEach((client) => client.clear());
    await server.close();
  }
});
