import assert from 'node:assert/strict';
import test from 'node:test';
import {
  batchStatus,
  getOpeningBalanceAccess,
  canApproveBatch,
  createBatchPayload,
  editAmount,
  isCashAccount,
  isGeneralAccount,
  lineKey,
  serverTotals,
  validationErrors,
} from './opening-balances.utils.js';
import {
  canViewRoute,
  filterNavigation,
} from '../../auth/route-permissions.js';
const form = { financialPeriodID: '4', openingDate: '2027-01-01' };
const line = {
  accountID: 6502,
  cashAccountID: 6502,
  openingDebit: '3301.80',
  openingCredit: '',
  descriptionAr: ' رصيد افتتاحي للخزنة ',
};

test('opening batch payload matches the published contract without frontend totals', () => {
  assert.deepEqual(createBatchPayload(form, [line]), {
    financialPeriodID: 4,
    openingDate: '2027-01-01T00:00:00',
    lines: [
      {
        accountID: 6502,
        openingDebit: 3301.8,
        openingCredit: 0,
        customerID: null,
        customerPolicyID: null,
        supplierID: null,
        bankAccountID: null,
        cashAccountID: 6502,
        descriptionAr: 'رصيد افتتاحي للخزنة',
      },
    ],
  });
  assert.deepEqual(serverTotals({ lines: [line] }), {
    debit: undefined,
    credit: undefined,
    difference: undefined,
  });
  assert.deepEqual(
    serverTotals({
      totalDebit: 9,
      totalCredit: 7,
      difference: 2,
      lines: [line],
    }),
    { debit: 9, credit: 7, difference: 2 }
  );
});

test('invalid dates, identifiers, negative amounts, extra decimal places and dual-sided rows are rejected', () => {
  for (const amount of [
    '-1',
    '1.001',
    '1e3',
    'NaN',
    'Infinity',
    '999999999999999999999999',
    'a',
  ])
    assert.throws(() =>
      createBatchPayload(form, [{ ...line, openingDebit: amount }])
    );
  assert.throws(() =>
    createBatchPayload(form, [{ ...line, openingCredit: '2.00' }])
  );
  assert.throws(() =>
    createBatchPayload({ ...form, openingDate: '2027-02-30' }, [line])
  );
  assert.throws(() =>
    createBatchPayload({ ...form, financialPeriodID: 0 }, [line])
  );
  assert.throws(() => createBatchPayload(form, [{ ...line, accountID: null }]));
  assert.throws(() =>
    createBatchPayload(form, [{ ...line, cashAccountID: 'bad' }])
  );
  assert.throws(() =>
    createBatchPayload(form, [{ ...line, openingDebit: '' }])
  );
});

test('debit and credit exclude one another while invalid edits leave the original value intact', () => {
  const edited = editAmount(
    { ...line, openingDebit: '', openingCredit: '10.00' },
    'openingDebit',
    '12.34'
  );
  assert.equal(edited.openingDebit, '12.34');
  assert.equal(edited.openingCredit, '');
  assert.equal(editAmount(edited, 'openingDebit', '-1'), edited);
  assert.equal(editAmount(edited, 'openingDebit', '1.123'), edited);
  assert.equal(editAmount(edited, 'openingDebit', '').openingDebit, '');
});

test('duplicate accounts and subledger amounts cannot be entered twice', () => {
  assert.throws(() => createBatchPayload(form, [line, line]));
  assert.throws(() =>
    createBatchPayload(form, [line, { ...line, cashAccountID: null }])
  );
  assert.throws(() => createBatchPayload(form, [{ ...line, supplierID: 5 }]));
  assert.throws(() =>
    createBatchPayload(form, [
      { accountID: 2, supplierID: 3, hasBatches: true, openingDebit: 10 },
    ])
  );
  assert.throws(() =>
    createBatchPayload(form, [
      { accountID: 2, customerPolicyID: 7, openingDebit: 10 },
    ])
  );
  const a = {
    accountID: 2,
    customerID: 3,
    customerPolicyID: 4,
    openingDebit: 10,
  };
  const b = { ...a, customerPolicyID: 5 };
  assert.notEqual(lineKey(a), lineKey(b));
  assert.equal(createBatchPayload(form, [a, b]).lines.length, 2);
});

test('approval fails closed for nonzero or unknown differences, errors and posted batches', () => {
  const batch = {
    status: 'Validated',
    difference: '0.00',
    reconciliation: {
      trialBalanceDebit: 100,
      trialBalanceCredit: 100,
      customerTrialBalance: 20,
      customerDetails: 20,
      customerDifference: 0,
      supplierTrialBalance: 30,
      supplierDetails: 30,
      supplierDifference: 0,
    },
  };
  assert.equal(canApproveBatch(batch), true);
  for (const status of ['Draft', 'Approved', 'Posted', 'Unknown', 1, null])
    assert.equal(canApproveBatch({ ...batch, status }), false);
  for (const difference of [
    1,
    -1,
    undefined,
    null,
    false,
    [],
    {},
    '',
    ' ',
    'invalid',
  ])
    assert.equal(canApproveBatch({ ...batch, difference }), false);
  assert.equal(canApproveBatch(batch, true), false);
  assert.equal(canApproveBatch({ ...batch, isPosted: true }), false);
  assert.equal(batchStatus({ status: 'Draft', isPosted: true }), 'Posted');
  assert.equal(
    canApproveBatch({ ...batch, errors: [{ message: 'مكرر' }] }),
    false
  );
  assert.equal(canApproveBatch(batch, false, { isValid: false }), false);
  assert.equal(canApproveBatch(batch, false, { success: false }), false);
  assert.equal(canApproveBatch({ ...batch, canApprove: false }), false);
});

test('validation problems retain their section, row and server reason', () => {
  assert.deepEqual(
    validationErrors({
      data: {
        errors: [
          { section: 'customers', rowNumber: 3, message: 'العميل غير موجود' },
        ],
      },
    }),
    [{ section: 'customers', rowNumber: 3, message: 'العميل غير موجود' }]
  );
  assert.deepEqual(validationErrors({ errors: { suppliers: ['رصيد مكرر'] } }), [
    { section: 'suppliers', message: 'رصيد مكرر' },
  ]);
});

test('only eligible final accounts are shown in general balances; cash identification is explicit', () => {
  const account = {
    accountID: 1,
    isActive: true,
    hasChildren: false,
    lockedInJournal: false,
  };
  assert.equal(isGeneralAccount(account), true);
  for (const props of [
    { isActive: false },
    { hasChildren: true },
    { isHeader: true },
    { isFinal: false },
    { lockedInJournal: true },
    { lockedInJournal: undefined },
    { customerID: 3 },
    { supplierID: 2 },
    { bankAccountID: 1 },
    { cashAccountID: 1 },
    { isCashAccount: true },
    { subledgerType: 'Customers' },
  ])
    assert.equal(isGeneralAccount({ ...account, ...props }), false);
  assert.equal(isCashAccount({ nameAr: 'الخزنة' }), false);
  assert.equal(isCashAccount({ isCashAccount: true }), true);
});

test('opening balance pages and reports use the backend OpeningBalances.View permission', () => {
  const routes = [
    '/opening-balance-batches',
    '/opening-balance-batches/new',
    '/opening-balance-batches/7',
    '/opening-balances-report',
  ];
  for (const route of routes) {
    assert.equal(
      canViewRoute({ OpeningBalances: { View: true } }, route),
      true
    );
    assert.equal(
      canViewRoute(
        { OpeningBalances: { View: false }, GeneralLedger: { View: true } },
        route
      ),
      false
    );
    assert.equal(
      canViewRoute(
        {
          GeneralLedger: { View: true },
          OpeningBalanceBatches: { View: true },
        },
        route
      ),
      false
    );
    assert.equal(canViewRoute({}, route), false);
  }
});

test('opening balance sidebar entry remains visible while its lock follows the real permission', () => {
  const navigation = [
    {
      name: 'المحاسبة',
      sub: [
        {
          name: 'دفعات الأرصدة الافتتاحية',
          link: '/opening-balance-batches',
          alwaysShowInSidebar: true,
        },
      ],
    },
  ];
  for (const [permissions, locked] of [
    [{}, true],
    [{ OpeningBalances: { View: false } }, true],
    [{ OpeningBalances: { View: true } }, false],
  ]) {
    const visible = filterNavigation(navigation, permissions);
    assert.equal(visible[0].sub.length, 1);
    assert.equal(visible[0].sub[0].permissionRequired, locked);
  }
});

test('create, review and approve each require their corresponding backend permission', () => {
  const denied = {
    canView: false,
    canCreate: false,
    canEdit: false,
    canPost: false,
  };
  assert.deepEqual(getOpeningBalanceAccess(), denied);
  assert.deepEqual(
    getOpeningBalanceAccess({
      OpeningBalances: { Create: true, Edit: true, Post: true },
    }),
    denied
  );
  for (const [permission, enabled] of [
    ['View', 'canView'],
    ['Create', 'canCreate'],
    ['Edit', 'canEdit'],
    ['Post', 'canPost'],
  ]) {
    const access = getOpeningBalanceAccess({
      OpeningBalances: { View: true, [permission]: true },
    });
    assert.equal(access.canView, true);
    for (const field of ['canCreate', 'canEdit', 'canPost'])
      assert.equal(access[field], field === enabled);
  }
  assert.deepEqual(
    getOpeningBalanceAccess({
      OpeningBalanceBatches: {
        View: true,
        Create: true,
        Edit: true,
        Post: true,
      },
    }),
    denied
  );
});
