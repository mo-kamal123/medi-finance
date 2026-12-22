import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFinancialPeriodPayload,
  financialDate,
  financialPeriodRows,
  periodContainsDate,
  periodState,
  resolvedPeriod,
  todayInCairo,
} from './financial-periods.utils.js';
import {
  canViewRoute,
  filterNavigation,
} from '../../auth/route-permissions.js';

test('period dates use Cairo today and include both date boundaries', () => {
  assert.equal(todayInCairo(new Date('2026-12-31T22:30:00Z')), '2027-01-01');
  const period = {
    startDate: '2027-03-01T00:00:00',
    endDate: '2027-03-31T00:00:00',
  };
  for (const date of ['2027-03-01', '2027-03-15', '2027-03-31'])
    assert.equal(periodContainsDate(period, date), true);
  for (const date of ['2027-02-28', '2027-04-01'])
    assert.equal(periodContainsDate(period, date), false);
  assert.equal(periodState({ isClosed: true }), 'closed');
  assert.equal(periodState({ isActive: false }), 'inactive');
  assert.equal(periodState({ isActive: true, isClosed: false }), 'open');
});

test('financial period headers validate dates, names and ordering', () => {
  const form = {
    nameAr: ' مارس ',
    nameEn: ' March ',
    periodType: 'Monthly',
    startDate: '2027-03-01',
    endDate: '2027-03-31',
    isActive: true,
  };
  assert.deepEqual(buildFinancialPeriodPayload(form), {
    nameAr: 'مارس',
    nameEn: 'March',
    periodType: 'Monthly',
    startDate: '2027-03-01T00:00:00',
    endDate: '2027-03-31T00:00:00',
    isActive: true,
  });
  for (const change of [
    { nameAr: '' },
    { nameEn: ' ' },
    { endDate: '2027-02-28' },
    { startDate: '2027-02-30' },
    { periodType: '' },
  ])
    assert.throws(() => buildFinancialPeriodPayload({ ...form, ...change }));
  for (const invalid of ['', '2027-02-29', '2027-13-01', 'bad'])
    assert.throws(() => financialDate(invalid));
  assert.equal(financialDate('2028-02-29T13:00:00'), '2028-02-29');
  assert.equal(
    Object.hasOwn(
      buildFinancialPeriodPayload({ ...form, isClosed: true }),
      'isClosed'
    ),
    false
  );
});

test('resolution trusts one server-selected period and rejects closed, inactive, ambiguous or mismatched results', () => {
  const valid = {
    financialPeriodID: 4,
    nameAr: 'مارس',
    isActive: true,
    isClosed: false,
    startDate: '2027-03-01',
    endDate: '2027-03-31',
  };
  assert.equal(
    resolvedPeriod({ data: { financialPeriod: valid } }, '2027-03-15')
      .financialPeriodID,
    4
  );
  for (const result of [
    null,
    [],
    [valid, valid],
    {},
    { id: 0 },
    { ...valid, isClosed: true },
    { ...valid, isActive: false },
    { ...valid, startDate: '2027-04-01' },
    { success: false, message: 'مقفلة' },
  ])
    assert.throws(() => resolvedPeriod(result, '2027-03-15'));
  assert.deepEqual(financialPeriodRows({ data: { items: [valid] } }), [valid]);
  assert.throws(() => financialPeriodRows({ success: false }));
});

test('financial period management requires its dedicated view permission and remains discoverable', () => {
  assert.equal(
    canViewRoute({ FinancialPeriods: { View: true } }, '/financial-periods'),
    true
  );
  assert.equal(
    canViewRoute({ FinancialPeriods: { View: false } }, '/financial-periods'),
    false
  );
  const [item] = filterNavigation(
    [
      {
        name: 'الفترات المالية',
        link: '/financial-periods',
        alwaysShowInSidebar: true,
      },
    ],
    {}
  );
  assert.equal(item.permissionRequired, true);
});
