import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

const base = '/src/features/accounting/company-account-settings/';
test('settings API preserves tenant scope, payload IDs and account eligibility', async () => {
  const prior = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => (key === 'token' ? 'test-session-token' : null),
  };
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
  });
  try {
    const api = await server.ssrLoadModule(
      `${base}company-account-settings.api.js`
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    let response = {
      companyId: 1,
      settings: [{ purpose: 'NewPurpose', accountId: null }],
    };
    let account = {
      accountID: 6498,
      accountCode: '120401010000',
      isActive: true,
      lockedInJournal: false,
    };
    let children = [];
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data: config.url.endsWith('/children')
          ? children
          : config.url === '/accounts/6498'
            ? account
            : response,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const controller = new AbortController();
    assert.equal(
      (await api.getCompanyAccountSettings(controller.signal)).settings[0]
        .purpose,
      'NewPurpose'
    );
    assert.equal(requests.at(-1).url, '/company-account-settings');
    assert.equal(requests.at(-1).method, 'get');
    assert.equal(requests.at(-1).signal, controller.signal);
    assert.equal(
      requests.at(-1).headers.Authorization,
      'Bearer test-session-token'
    );
    assert.equal(requests.at(-1).params, undefined);
    response = { success: true, companyId: 1, updated: 1 };
    await api.saveCompanyAccountSettings([
      {
        purpose: 'Cash',
        accountId: '6498',
        companyId: 100,
        accountCode: '120401010000',
        isEditable: true,
      },
    ]);
    assert.equal(requests.at(-1).method, 'put');
    assert.equal(requests.at(-1).url, '/company-account-settings');
    assert.deepEqual(JSON.parse(requests.at(-1).data), [
      { purpose: 'Cash', accountId: 6498 },
    ]);
    for (const value of [
      [],
      [{ purpose: 'Cash', accountId: null }],
      [{ purpose: '', accountId: 1 }],
    ])
      await assert.rejects(api.saveCompanyAccountSettings(value));
    response = { success: false, message: 'لا يمكن تعديل هذا الإعداد' };
    await assert.rejects(
      api.saveCompanyAccountSettings([{ purpose: 'Bank', accountId: 6498 }]),
      /لا يمكن تعديل/
    );
    response = { data: { success: false, message: 'الحساب غير مناسب' } };
    await assert.rejects(
      api.saveCompanyAccountSettings([{ purpose: 'Cash', accountId: 6498 }]),
      /الحساب غير مناسب/
    );
    response = {};
    await assert.rejects(
      api.saveCompanyAccountSettings([{ purpose: 'Cash', accountId: 6498 }]),
      /تأكيد/
    );
    await assert.rejects(api.getCompanyAccountSettings(), /قراءة/);
    response = [
      account,
      { ...account, accountID: 2, isActive: false },
      { ...account, accountID: 3, lockedInJournal: true },
      { ...account, accountID: 4, lockedInJournal: undefined },
    ];
    assert.deepEqual(
      await api.searchSettingAccounts('120', 'Asset', controller.signal),
      [account]
    );
    assert.deepEqual(requests.at(-1).params, {
      searchText: '120',
      isActive: true,
      accountType: 'Asset',
    });
    assert.equal(requests.at(-1).signal, controller.signal);
    assert.equal(
      (await api.validateSettingAccount(account, { allowParent: false }))
        .accountID,
      6498
    );
    assert.equal(requests.at(-1).url, '/accounts/6498/children');
    children = [{ accountID: 33 }];
    await assert.rejects(
      api.validateSettingAccount(account, { allowParent: false }),
      /ليس له أبناء/
    );
    assert.equal(
      (await api.validateSettingAccount(account, { allowParent: true }))
        .accountID,
      6498
    );
    assert.equal(requests.at(-1).url, '/accounts/6498');
    account = { ...account, lockedInJournal: true };
    await assert.rejects(
      api.validateSettingAccount(account, { allowParent: true }),
      /غير مقفل/
    );
    account = { ...account, lockedInJournal: false, isActive: false };
    await assert.rejects(
      api.validateSettingAccount(account, { allowParent: true }),
      /نشط/
    );
    account = { ...account, isActive: true, hasChildren: true };
    children = [];
    await assert.rejects(
      api.validateSettingAccount(account, { allowParent: false }),
      /ليس له أبناء/
    );
    for (const config of requests)
      assert.equal(
        /companyid/i.test(
          JSON.stringify(config.params ?? {}) + (config.data ?? '')
        ),
        false
      );
    controller.abort();
    await assert.rejects(api.getCompanyAccountSettings(controller.signal), {
      name: 'CanceledError',
    });
  } finally {
    await server.close();
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  }
});
