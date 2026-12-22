import assert from 'node:assert/strict';
import test from 'node:test';
import { isSuperAdmin } from '../auth/authorization.js';
import { canViewRoute, filterNavigation } from '../auth/route-permissions.js';
import {
  buildCreateCompanyPayload,
  companyRows,
  filterCompanies,
} from './companies.utils.js';
import { createUserSchema } from '../user-management/validation/create-user.validation.js';
import {
  buildCreateUserPayload,
  buildUpdateUserPayload,
} from '../user-management/api/user-payloads.js';

const companies = [
  {
    companyID: 2,
    companyCode: 'MEDI',
    nameAr: 'ميدي فاينانس',
    nameEn: 'Medi Finance',
    isActive: true,
  },
  {
    companyID: 3,
    companyCode: 'OLD',
    nameAr: 'قديمة',
    nameEn: 'Old Company',
    isActive: false,
  },
];
const roles = [{ id: 1, name: 'Accountant' }];
const values = {
  firstName: 'Ahmed',
  lastName: 'Ali',
  mobileNumber: '01000000000',
  password: 'StrongPassword123',
  confirmPassword: 'StrongPassword123',
  roleId: '1',
  companyID: '2',
};

test('only an authenticated Super Admin identity exposes company management', () => {
  for (const profile of [
    { roles: ['SuperAdmin'] },
    { roles: ['Super Admin'] },
    { roles: ['super_admin'] },
    { isSuperAdmin: true },
  ]) {
    assert.equal(isSuperAdmin(profile), true);
    assert.equal(canViewRoute({}, '/companies', profile), true);
  }
  for (const profile of [
    null,
    {},
    { roles: ['Admin'] },
    { roles: ['Accountant'] },
    { roles: ['NotSuperAdmin'] },
    { isSuperAdmin: false, roles: ['SuperAdmin'] },
  ]) {
    assert.equal(isSuperAdmin(profile), false);
    assert.equal(
      canViewRoute({ Companies: { View: true } }, '/companies', profile),
      false
    );
  }
  const navigation = [
    {
      name: 'الإدارة',
      sub: [
        { name: 'الشركات', link: '/companies' },
        { name: 'المستخدمون', link: '/users' },
      ],
    },
  ];
  assert.deepEqual(
    filterNavigation(
      navigation,
      { Users: { View: true } },
      { roles: ['Accountant'] }
    )[0].sub.map(({ link }) => link),
    ['/users']
  );
  assert.deepEqual(
    filterNavigation(navigation, {}, { roles: ['SuperAdmin'] })[0].sub.map(
      ({ link }) => link
    ),
    ['/companies']
  );
});

test('company creation uppercases a unique code and sends only its documented fields', () => {
  assert.deepEqual(
    buildCreateCompanyPayload({
      companyCode: ' next ',
      nameAr: ' جديدة ',
      nameEn: ' New ',
      companyID: 99,
      isActive: true,
    }),
    { companyCode: 'NEXT', nameAr: 'جديدة', nameEn: 'New' }
  );
  for (const form of [
    { companyCode: '', nameAr: 'شركة' },
    { companyCode: 'NEW', nameAr: ' ' },
    { companyCode: 'medi', nameAr: 'شركة' },
    { companyCode: 'old', nameAr: 'شركة' },
  ])
    assert.throws(() => buildCreateCompanyPayload(form, companies));
  assert.equal(
    buildCreateCompanyPayload({ companyCode: 'NEW', nameAr: 'جديدة' }).nameEn,
    ''
  );
  assert.deepEqual(companyRows({ data: companies }), companies);
  assert.throws(
    () => companyRows({ success: false, message: 'Denied' }),
    /Denied/
  );
});

test('company search covers both names and the code case-insensitively', () => {
  assert.deepEqual(
    filterCompanies(companies, ' medi ').map(({ companyID }) => companyID),
    [2]
  );
  assert.deepEqual(
    filterCompanies(companies, 'فاينانس').map(({ companyID }) => companyID),
    [2]
  );
  assert.deepEqual(
    filterCompanies(companies, 'OLD COMPANY').map(({ companyID }) => companyID),
    [3]
  );
  assert.equal(filterCompanies(companies, '').length, 2);
  assert.equal(filterCompanies(companies, 'unknown').length, 0);
});

test('ordinary user creation omits company IDs; Super Admin selection is optional and validated', () => {
  const ordinary = createUserSchema(roles).parse(values);
  assert.equal(Object.hasOwn(ordinary, 'companyID'), false);
  assert.equal(
    Object.hasOwn(buildCreateUserPayload(values), 'companyID'),
    false
  );
  const schema = createUserSchema(roles, undefined, {
    allowCompanySelection: true,
    companies,
  });
  assert.equal(buildCreateUserPayload(schema.parse(values), true).companyID, 2);
  assert.equal(
    Object.hasOwn(
      buildCreateUserPayload(schema.parse({ ...values, companyID: '' }), true),
      'companyID'
    ),
    false
  );
  for (const companyID of ['0', '-1', '1.5', '3', '999'])
    assert.equal(schema.safeParse({ ...values, companyID }).success, false);
  assert.throws(() =>
    buildCreateUserPayload({ ...values, companyID: -1 }, true)
  );
  const editing = {
    firstName: 'Ahmed',
    lastName: 'Ali',
    mobileNumber: '01000000000',
    roleId: '1',
    isActive: true,
    companyID: '2',
  };
  assert.equal(
    Object.hasOwn(
      createUserSchema(roles, editing, {
        allowCompanySelection: true,
        companies,
      }).parse(editing),
      'companyID'
    ),
    false
  );
  assert.equal(
    Object.hasOwn(buildUpdateUserPayload(editing), 'companyID'),
    false
  );
});
