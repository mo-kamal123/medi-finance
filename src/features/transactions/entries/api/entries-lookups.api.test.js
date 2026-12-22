import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('journal types and customer searches use the requested endpoints and maintain journal customer IDs', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, entries: [] },
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const entries = await server.ssrLoadModule(
      '/src/features/transactions/entries/api/entries.api.js'
    );
    const customers = await server.ssrLoadModule(
      '/src/features/master-data/customers/api/customers.api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    const accounts = [
      {
        customerID: 165,
        customerPolicyID: 73,
        accountNameAr: 'Domty - 2163-153',
        customerName: 'Domty',
        accountCode: '001-A',
      },
      {
        customerID: 165,
        customerPolicyID: 74,
        accountNameAr: 'Domty - 2163-174',
        customerName: 'Domty',
        accountCode: '001-B',
      },
    ];
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data:
          config.url === '/journal-entries/types'
            ? { data: [{ value: 'FromBackend', nameAr: 'قيد من الخادم' }] }
            : { data: { items: accounts } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    assert.deepEqual(await entries.getJournalEntryTypes(), [
      { value: 'FromBackend', label: 'قيد من الخادم' },
    ]);
    assert.equal(requests.at(-1).url, '/journal-entries/types');
    const result = await customers.getCustomerPartiesFromAccounts({
      search: 'العميل',
      pageSize: 20,
    });
    assert.equal(result.items.length, 2);
    assert.equal(result.items[0].clientName, 'Domty - 2163-153');
    assert.equal(result.items[0].customerPolicyID, 73);
    assert.equal(result.items[0].customerID, 165);
    assert.equal(requests.at(-1).url, '/customers/accounts');
    assert.deepEqual(requests.at(-1).params, {
      pageNumber: 1,
      pageSize: 20,
      search: 'العميل',
      isActivated: true,
    });
    await customers.getCustomerPartiesFromAccounts({ customerId: 165 });
    assert.equal(requests.at(-1).params.customerId, 165);
    assert.equal(
      requests.some(
        ({ url }) => url === '/customers' || url === '/customers/165'
      ),
      false
    );
    const { journalEntrySchema } = await server.ssrLoadModule(
      '/src/features/transactions/entries/validation/journal-entry.validation.js'
    );
    const { buildJournalEntryPayload } = await server.ssrLoadModule(
      '/src/features/transactions/entries/utils/journal-entry.utils.jsx'
    );
    const form = {
      entryDate: '2027-03-15',
      journalType: 'FromBackend',
      statusID: '0',
      details: [
        {
          rowKey: 'one',
          accountID: '100',
          customerID: '165',
          customerPolicyID: '73',
          debitAmount: '10',
        },
        { rowKey: 'two', accountID: '200', creditAmount: '10' },
      ],
    };
    const parsed = journalEntrySchema.parse(form);
    const payload = buildJournalEntryPayload(parsed);
    for (const save of [
      entries.createJournalEntry,
      (body) => entries.updateJournalEntry({ id: 7, ...body }),
    ]) {
      await save(payload);
      const sent = JSON.parse(requests.at(-1).data);
      assert.equal(sent.details[0].customerID, 165);
      assert.equal(sent.details[0].customerPolicyID, 73);
      assert.equal(sent.details[1].customerPolicyID, null);
    }
    assert.equal(
      journalEntrySchema.safeParse({
        ...form,
        details: [{ ...form.details[0], customerID: '' }, form.details[1]],
      }).success,
      false
    );
    assert.equal(
      journalEntrySchema.safeParse({
        ...form,
        details: [{ ...form.details[0], supplierID: '9' }, form.details[1]],
      }).success,
      false
    );
    // Invoice account-code selectors continue to receive their original data.
    assert.equal(
      (await customers.getCustomerAccounts()).items[0].accountCode,
      '001-A'
    );
  } finally {
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
