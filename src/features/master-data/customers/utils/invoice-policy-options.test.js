import assert from 'node:assert/strict';
import test from 'node:test';
import { buildInvoicePolicyOptions } from './invoice-policy-options.js';

test('policies with null account codes remain selectable by customerPolicyID', () => {
  const accounts = [
    { customerPolicyID: 73, policyID: 153, policyDisplayName: 'Domty - 2163-153' },
    { customerPolicyID: 74, policyID: 174, policyDisplayName: 'Domty - 2163-174' },
    { customerPolicyID: 75, policyID: 190, policyDisplayName: 'Domty - 2163-190' },
  ].map((policy) => ({ ...policy, accountCode: null, accountID: null, isAccountActive: false, isLinkedToPolicy: true }));
  assert.deepEqual(buildInvoicePolicyOptions(accounts), accounts.map((policy) => ({
    value: String(policy.customerPolicyID),
    label: policy.policyDisplayName,
    accountCode: '',
  })));
});

test('policy options preserve existing account codes and ignore rows without a policy', () => {
  assert.deepEqual(buildInvoicePolicyOptions([
    { customerPolicyID: 73, accountCode: '001', accountNameAr: 'Policy account' },
    { customerPolicyID: null, accountCode: '002' },
  ]), [{ value: '73', label: 'Policy account', accountCode: '001' }]);
});
