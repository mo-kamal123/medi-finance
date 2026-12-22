import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('companies and user APIs follow exact contracts and keep company selection optional', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, entries: [] },
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const api = await server.ssrLoadModule(
      '/src/features/companies/companies.api.js'
    );
    const users = await server.ssrLoadModule(
      '/src/features/user-management/api/users.api.js'
    );
    const entries = await server.ssrLoadModule(
      '/src/features/transactions/entries/api/entries.api.js'
    );
    const invoices = await server.ssrLoadModule(
      '/src/features/transactions/invoices/shared/api/invoices-api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const company = {
      companyID: 2,
      companyCode: 'MEDI',
      nameAr: 'ميدي فاينانس',
      nameEn: 'Medi Finance',
      isActive: true,
    };
    const requests = [];
    let response = [company];
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data:
          config.url === '/financial-periods/resolve'
            ? { financialPeriodID: 4, isActive: true, isClosed: false }
            : response,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    assert.deepEqual(await api.getCompanies(), [company]);
    assert.equal(requests.at(-1).url, '/companies');
    assert.equal(requests.at(-1).params, undefined);
    response = company;
    assert.deepEqual(await api.getCurrentCompany(), company);
    assert.equal(requests.at(-1).url, '/companies/current');
    for (const [save, dateField] of [
      [entries.createJournalEntry, 'entryDate'],
      [invoices.createInvoice, 'invoiceDate'],
    ]) {
      await save({ [dateField]: '2027-03-15T00:00:00' });
      const financialBody = JSON.parse(requests.at(-1).data);
      assert.equal(Object.hasOwn(financialBody, 'companyID'), false);
      assert.equal(Object.hasOwn(financialBody, 'companyId'), false);
      assert.equal(requests.at(-1).headers['X-Company-ID'], undefined);
    }
    assert.equal(requests.at(-1).params, undefined);
    await api.createCompany({
      companyCode: ' medi ',
      nameAr: ' ميدي فاينانس ',
      nameEn: ' Medi Finance ',
      companyID: 999,
    });
    assert.equal(requests.at(-1).url, '/companies');
    assert.deepEqual(JSON.parse(requests.at(-1).data), {
      companyCode: 'MEDI',
      nameAr: 'ميدي فاينانس',
      nameEn: 'Medi Finance',
    });
    const values = {
      companyID: '2',
      firstName: 'Ahmed',
      lastName: 'Ali',
      mobileNumber: '01000000000',
      password: 'StrongPassword123',
      roleId: 1,
    };
    await users.createUser(values);
    assert.equal(requests.at(-1).url, '/users');
    assert.equal(
      Object.hasOwn(JSON.parse(requests.at(-1).data), 'companyID'),
      false
    );
    await users.createUser(values, { allowCompanySelection: true });
    assert.deepEqual(JSON.parse(requests.at(-1).data), {
      ...values,
      companyID: 2,
    });
    await users.createUser(
      { ...values, companyID: '' },
      { allowCompanySelection: true }
    );
    assert.equal(
      Object.hasOwn(JSON.parse(requests.at(-1).data), 'companyID'),
      false
    );
    await users.updateUser(7, { ...values, isActive: true });
    assert.equal(requests.at(-1).url, '/users/7');
    assert.equal(
      Object.hasOwn(JSON.parse(requests.at(-1).data), 'companyID'),
      false
    );
    response = { success: false, message: 'الكود مستخدم بالفعل' };
    await assert.rejects(
      api.createCompany({ companyCode: 'MEDI', nameAr: 'ميدي' }),
      /الكود مستخدم/
    );
    await assert.rejects(users.createUser(values), /الكود مستخدم/);
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
