import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canValidateBatch,
  canApproveBatch,
  createBatchPayload,
  reconciliationReady,
  reconciliationTotals,
} from './opening-balances.utils.js';
import { manualOpeningLine } from './opening-manual.utils.js';
import {
  createOpeningImportsApi,
  openingImportsApi,
} from './opening-imports.api.js';
const form = { financialPeriodID: 4, openingDate: '2027-01-01' };
const batch = {
  batchID: 7,
  status: 'Draft',
  difference: 0,
  reconciliation: {
    trialBalanceDebit: 100,
    trialBalanceCredit: 100,
    customerTrialBalance: 30,
    customerDetails: 30,
    customerDifference: 0,
    supplierTrialBalance: 40,
    supplierDetails: 40,
    supplierDifference: 0,
    accountDifferences: [{ difference: 0, isMatched: true }],
  },
};
test('validation requires authoritative known matching totals for the trial balance and both subledgers', () => {
  assert.equal(canValidateBatch(batch), true);
  assert.equal(canValidateBatch(batch, true), false);
  assert.equal(canValidateBatch({ ...batch, canValidate: false }), false);
  assert.equal(canValidateBatch({ ...batch, status: 'Posted' }), false);
  assert.equal(canValidateBatch({ ...batch, status: 'Approved' }), false);
  assert.equal(
    canValidateBatch({ ...batch, reconciliation: undefined }),
    false
  );
  assert.equal(
    canValidateBatch({
      ...batch,
      reconciliation: { ...batch.reconciliation, accountDifferences: {} },
    }),
    false
  );
  assert.equal(
    canValidateBatch({
      ...batch,
      reconciliation: {
        ...batch.reconciliation,
        accountDifferences: [{ difference: 1, isMatched: false }],
      },
    }),
    false
  );
  for (const key of Object.keys(batch.reconciliation).filter(
    (k) => k !== 'accountDifferences'
  )) {
    for (const value of [undefined, null, '', false, 'invalid'])
      assert.equal(
        reconciliationReady({
          ...batch,
          reconciliation: { ...batch.reconciliation, [key]: value },
        }),
        false,
        key
      );
  }
  for (const key of ['difference', 'customerDifference', 'supplierDifference'])
    assert.equal(
      canValidateBatch({
        ...batch,
        difference: 5,
        reconciliation: { ...batch.reconciliation, [key]: 5 },
      }),
      false
    );
  assert.equal(
    canValidateBatch({
      ...batch,
      reconciliation: { ...batch.reconciliation, trialBalanceCredit: 99 },
    }),
    false
  );
  assert.equal(canApproveBatch(batch), false);
  assert.equal(canApproveBatch({ ...batch, status: 'Validated' }), true);
  assert.equal(
    canApproveBatch({
      ...batch,
      status: 'Validated',
      reconciliation: { ...batch.reconciliation, customerDifference: 1 },
    }),
    false
  );
  assert.equal(
    reconciliationTotals({ lines: [{ openingDebit: 1000 }] }).debit,
    undefined
  );
});
test('empty sessions use the published create shape without fabricated accounting totals', () => {
  assert.deepEqual(createBatchPayload(form, [], { allowEmpty: true }), {
    financialPeriodID: 4,
    openingDate: '2027-01-01T00:00:00',
    lines: [],
  });
  assert.throws(() =>
    createBatchPayload({ ...form, openingDate: '' }, [], { allowEmpty: true })
  );
});
test('manual customer policies preserve the backend account mapping and policy name in the submitted line', () => {
  const record = {
    accountID: 120,
    customerID: 5,
    customerPolicyID: 8,
    accountNameAr: 'Domty - 2163-153',
    customerNameAr: 'Domty',
    controlAccountNameAr: 'عملاء التأمين',
  };
  const line = manualOpeningLine('customers', record);
  assert.equal(line.policyNameAr, 'Domty - 2163-153');
  assert.equal(line.accountNameAr, 'عملاء التأمين');
  const payload = createBatchPayload(form, [{ ...line, openingDebit: '10.25' }])
    .lines[0];
  assert.equal(payload.accountID, 120);
  assert.equal(payload.customerID, 5);
  assert.equal(payload.customerPolicyID, 8);
  assert.equal(payload.openingDebit, 10.25);
  assert.equal(payload.openingCredit, 0);
  assert.equal(
    manualOpeningLine('customers', { ...record, customerPolicyID: null })
      .customerPolicyID,
    null
  );
  assert.throws(() =>
    manualOpeningLine('customers', { ...record, accountID: null })
  );
  assert.throws(() =>
    manualOpeningLine('customers', { ...record, customerID: null })
  );
  assert.throws(() =>
    manualOpeningLine('customers', { ...record, isActive: false })
  );
});
test('direct suppliers require confirmed absence of batches; general, bank and cash identities come from backend', () => {
  const supplier = { accountID: 200, supplierID: 6, hasBatches: false };
  assert.equal(manualOpeningLine('suppliers', supplier).supplierID, 6);
  for (const changes of [
    { hasBatches: true },
    { hasBatches: undefined },
    { batches: [{ batchID: 3 }] },
    { batchCount: 2 },
  ])
    assert.throws(() =>
      manualOpeningLine('suppliers', { ...supplier, ...changes })
    );
  assert.equal(
    manualOpeningLine('cash', { accountID: 6502, isCashAccount: true })
      .cashAccountID,
    6502
  );
  assert.throws(() =>
    manualOpeningLine('cash', { accountID: 6502, nameAr: 'خزنة' })
  );
  assert.equal(
    manualOpeningLine('banks', { accountID: 20, bankAccountID: 8 })
      .bankAccountID,
    8
  );
  assert.throws(() => manualOpeningLine('banks', { bankAccountID: 8 }));
  assert.throws(() =>
    manualOpeningLine('general', {
      accountID: 20,
      isCustomerAccount: true,
      lockedInJournal: false,
    })
  );
});
test('unpublished import operations reject explicitly and never supply mock preview or reconciliation', async () => {
  for (const operation of Object.values(openingImportsApi)) {
    assert.equal(operation.available, false);
    await assert.rejects(operation.execute({ sessionID: 7 }), /غير متاحة/);
  }
  const calls = [];
  const response = {
    previewID: 'server-preview',
    validRows: 2,
    rejectedRows: 1,
  };
  const api = createOpeningImportsApi({
    previewCustomers: async (...args) => {
      calls.push(args);
      return response;
    },
  });
  assert.equal(api.previewCustomers.available, true);
  assert.equal(await api.previewCustomers.execute(7, 'file'), response);
  assert.deepEqual(calls, [[7, 'file']]);
  assert.equal(api.commitCustomers.available, false);
});
