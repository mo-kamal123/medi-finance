import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeJournalTypes } from './journal-types.js';
import {
  customerAccountParties,
  customerAccountPartyKey,
  matchesCustomerAccountParty,
} from '../../../master-data/customers/utils/customer-account-parties.js';
import { withoutFinancialPeriod } from '../../../../shared/utils/financial-period-payload.js';

test('journal type choices preserve backend values and labels without a static fallback', () => {
  assert.deepEqual(
    normalizeJournalTypes({
      data: [
        { value: 'CustomEntry', nameAr: 'نوع قيد مخصص' },
        { name: 'DailyEntry', displayNameAr: 'قيد يومي من الخادم' },
        'ImportedEntry',
      ],
    }),
    [
      { value: 'CustomEntry', label: 'نوع قيد مخصص' },
      { value: 'DailyEntry', label: 'قيد يومي من الخادم' },
      { value: 'ImportedEntry', label: 'ImportedEntry' },
    ]
  );
  assert.deepEqual(normalizeJournalTypes([]), []);
  assert.deepEqual(
    normalizeJournalTypes({ types: [{ type: 'Adjustment', nameAr: 'تسوية' }] }),
    [{ value: 'Adjustment', label: 'تسوية' }]
  );
  assert.throws(
    () => normalizeJournalTypes({ success: false, message: 'Failed' }),
    /Failed/
  );
  assert.throws(() => normalizeJournalTypes({}));
});

test('account-backed customer search keeps each policy and displays its accountNameAr', () => {
  const customers = customerAccountParties([
    {
      accountCode: '001-POLICY',
      customerID: 165,
      customerName: 'العميل',
      accountNameAr: 'Domty - 2163-153',
      customerPolicyID: 73,
    },
    {
      accountCode: '002-POLICY',
      customerID: 165,
      customerPolicyID: 74,
      customerName: 'العميل',
      accountNameAr: 'Domty - 2163-174',
    },
    {
      accountCode: 'DUPLICATE',
      customerID: 165,
      customerPolicyID: 73,
      accountNameAr: 'Duplicate',
    },
    { accountCode: '003', customerId: '166', customerNameAr: 'عميل آخر' },
    { accountCode: 'NO-CUSTOMER', accountID: 998 },
    { accountCode: 'INVALID', customerID: 0 },
  ]);
  assert.equal(customers.length, 3);
  assert.equal(customers[0].customerID, 165);
  assert.equal(customers[0].clientName, 'Domty - 2163-153');
  assert.equal(customers[0].customerPolicyID, 73);
  assert.equal(customers[1].customerPolicyID, 74);
  assert.notEqual(
    customerAccountPartyKey(customers[0]),
    customerAccountPartyKey(customers[1])
  );
  assert.equal(matchesCustomerAccountParty(customers[0], '165', '73'), true);
  assert.equal(matchesCustomerAccountParty(customers[0], '165', '74'), false);
  assert.equal(customers[0].accountCode, '001-POLICY');
  assert.equal(customers[2].customerID, 166);
  assert.equal(customers[2].customerPolicyID, null);
});

test('operational payloads omit legacy financial period values without mutating their form data', () => {
  const original = {
    entryDate: '2027-03-15',
    financialPeriodID: 4,
    financialPeriodId: 5,
    financialPeriod: 6,
    FinancialPeriodID: 7,
    description: 'قيد',
  };
  assert.deepEqual(withoutFinancialPeriod(original), {
    entryDate: '2027-03-15',
    description: 'قيد',
  });
  assert.equal(original.financialPeriodID, 4);
});
