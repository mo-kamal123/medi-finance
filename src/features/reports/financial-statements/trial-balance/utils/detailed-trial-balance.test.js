import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDetailedChildrenParams,
  normalizeDetailedNodes,
  trialBalanceNodeKey,
  unwrapDetailedNodes,
} from './detailed-trial-balance.js';
import {
  generalAccountReports,
  reportRouteAliases,
  buildReportRequest,
} from '../../../general-accounts/report-catalog.js';
import { canViewRoute } from '../../../../auth/route-permissions.js';

test('customer identities retain their account and remain independent in the tree', () => {
  const [account] = normalizeDetailedNodes([
    { accountID: 120201010000, hasChildren: false },
  ]);
  assert.equal(account.hasChildren, true);
  const customers = normalizeDetailedNodes(
    [
      { nodeType: 'Customer', customerId: 11, nameAr: 'العميل الأول' },
      { nodeType: 'Customer', customerId: 12, nameAr: 'العميل الثاني' },
    ],
    account
  );
  assert.equal(customers[0].accountID, account.accountID);
  assert.equal(customers[0].accountNameAr, 'العميل الأول');
  assert.notEqual(
    trialBalanceNodeKey(customers[0]),
    trialBalanceNodeKey(customers[1])
  );
  assert.notEqual(
    trialBalanceNodeKey(account),
    trialBalanceNodeKey(customers[0])
  );
  const [otherAccount] = normalizeDetailedNodes([{ accountId: 200 }]);
  const [sameCustomer] = normalizeDetailedNodes(
    [{ customerId: 11 }],
    otherAccount
  );
  assert.notEqual(
    trialBalanceNodeKey(customers[0]),
    trialBalanceNodeKey(sameCustomer)
  );
  assert.deepEqual(
    buildDetailedChildrenParams(customers[0], {
      fromDate: '2026-01-01',
      accountId: 999,
      customerId: 999,
    }),
    {
      fromDate: '2026-01-01',
      nodeType: 'Customer',
      accountId: 120201010000,
      customerId: 11,
    }
  );
  assert.deepEqual(buildDetailedChildrenParams(account, { customerId: 999 }), {
    nodeType: 'Account',
    accountId: 120201010000,
  });
});

test('customer children are terminal unless they contain an explicit supported node type', () => {
  const [customer] = normalizeDetailedNodes([{ accountId: 1, customerId: 2 }]);
  const [detail] = normalizeDetailedNodes(
    [{ id: 3, nameAr: 'تفاصيل العميل' }],
    customer
  );
  assert.equal(detail.hasChildren, false);
  assert.equal(detail.accountNameAr, 'تفاصيل العميل');
  assert.throws(() => buildDetailedChildrenParams(detail));
  assert.throws(() =>
    buildDetailedChildrenParams({ nodeType: 'Customer', accountId: 1 })
  );
  assert.deepEqual(unwrapDetailedNodes({ data: { children: [detail] } }), [
    detail,
  ]);
  assert.deepEqual(unwrapDetailedNodes([]), []);
});

test('the detailed report has its own navigation and inherits trial balance permissions', () => {
  const report = generalAccountReports.find(
    ({ id }) => id === 'detailed-trial-balance'
  );
  assert.ok(report.existing);
  assert.equal(
    reportRouteAliases.some(({ id }) => id === report.id),
    false
  );
  assert.equal(
    buildReportRequest(report, report.defaults).params.viewMode,
    'Detailed'
  );
  assert.equal(
    canViewRoute({ TrialBalance: { View: true } }, '/detailed-trial-balance'),
    true
  );
  assert.equal(
    canViewRoute({ TrialBalance: { View: false } }, '/detailed-trial-balance'),
    false
  );
});
