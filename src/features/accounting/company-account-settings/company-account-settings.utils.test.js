import assert from 'node:assert/strict';
import test from 'node:test';
import {
  accountId,
  buildSettingsChanges,
  groupSettings,
  matchesSetting,
  selectableAccount,
  settingsErrorMessage,
} from './company-account-settings.utils.js';

const cash = {
  purpose: 'Cash',
  nameAr: 'الصندوق',
  accountId: 6502,
  accountCode: '120401010000',
  accountName: 'خزينة الإدارة',
  isEditable: true,
};
const selected = {
  accountID: 6498,
  accountCode: '120000000000',
  nameAr: 'حساب جديد',
  isActive: true,
  lockedInJournal: false,
};

test('settings remain dynamic, searchable and grouped with a fallback for new purposes', () => {
  const items = [
    cash,
    { purpose: 'CustomerManagement' },
    { purpose: 'SupplierManagement' },
    { purpose: 'Bank' },
    { purpose: 'OpeningBalance' },
    { purpose: 'BatchDiscount' },
    { purpose: 'NewBackendSetting' },
  ];
  const groups = groupSettings(items);
  assert.deepEqual(
    groups.map((g) => g.key),
    ['cash', 'customers', 'suppliers', 'banks', 'closing', 'batches', 'other']
  );
  assert.equal(groups.at(-1).settings[0].purpose, 'NewBackendSetting');
  assert.equal(groups.flatMap((g) => g.settings).length, items.length);
  assert.equal(matchesSetting(cash, '  الصندوق '), true);
  assert.equal(matchesSetting(cash, '120401'), true);
  assert.equal(matchesSetting(cash, 'الإدارة'), true);
  assert.equal(matchesSetting(cash, 'حساب جديد', selected), true);
  assert.equal(matchesSetting(cash, 'غير موجود'), false);
});

test('payload includes only edited, editable settings and uses internal IDs', () => {
  const items = [
    cash,
    { purpose: 'ReadOnly', isEditable: false, accountId: null },
  ];
  assert.deepEqual(buildSettingsChanges(items, {}), []);
  assert.deepEqual(
    buildSettingsChanges(items, { Cash: { ...selected, accountID: 6502 } }),
    []
  );
  assert.deepEqual(
    buildSettingsChanges(items, {
      Cash: selected,
      ReadOnly: selected,
      Unknown: selected,
    }),
    [{ purpose: 'Cash', accountId: 6498 }]
  );
  assert.equal(accountId(selected), 6498);
  for (const patch of [
    { isActive: false },
    { lockedInJournal: true },
    { lockedInJournal: undefined },
    { accountID: 0 },
  ]) {
    assert.equal(selectableAccount({ ...selected, ...patch }), false);
    assert.throws(() =>
      buildSettingsChanges(items, { Cash: { ...selected, ...patch } })
    );
  }
  assert.deepEqual(
    buildSettingsChanges([{ purpose: 'constructor', isEditable: true }], {}),
    []
  );
});

test('backend validation messages remain visible', () => {
  assert.equal(
    settingsErrorMessage({
      response: {
        data: { message: 'فشل الحفظ', errors: { accountId: ['الحساب مقفل'] } },
      },
    }),
    'فشل الحفظ — الحساب مقفل'
  );
  assert.equal(
    settingsErrorMessage({ response: { data: 'الحساب لا يتبع الشركة' } }),
    'الحساب لا يتبع الشركة'
  );
});
