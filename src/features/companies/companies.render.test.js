import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { Provider } from 'react-redux';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

test('company pages and user creation expose company controls only for Super Admin', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
  });
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, retry: false, gcTime: Infinity },
    },
  });
  try {
    const { default: i18n } = await server.ssrLoadModule('/src/app/i18n/index.js');
    await i18n.changeLanguage('ar');
    const { AuthProfileContext } = await server.ssrLoadModule(
      '/src/features/auth/auth-profile-context.js'
    );
    const { default: Companies } = await server.ssrLoadModule(
      '/src/features/companies/companies-page.jsx'
    );
    const { default: CurrentCompany } = await server.ssrLoadModule(
      '/src/features/companies/current-company.jsx'
    );
    const { default: UserPage } = await server.ssrLoadModule(
      '/src/features/user-management/pages/user-form-page.jsx'
    );
    const companies = [
      {
        companyID: 987654321,
        companyCode: 'MEDI',
        nameAr: 'ميدي فاينانس',
        nameEn: 'Medi Finance',
        isActive: true,
        createdAt: '2026-12-22T00:00:00',
      },
    ];
    client.setQueryData(['companies', 'list'], companies);
    client.setQueryData(['companies', 'current'], companies[0]);
    client.setQueryData(['roles'], [{ id: 1, name: 'Accountant' }]);
    client.setQueryData(['users', 'detail', '7'], {
      id: '7',
      firstName: 'Ahmed',
      lastName: 'Ali',
      mobileNumber: '01000000000',
      roleId: 1,
      isActive: true,
    });
    const { store } = await server.ssrLoadModule('/src/app/store/store.js');
    const admin = { roles: ['SuperAdmin'], permissions: {} };
    const normal = { roles: ['Accountant'], permissions: {} };
    const render = (Component, profile, route, path = route) =>
      renderToStaticMarkup(
        createElement(
          QueryClientProvider,
          { client },
          createElement(
            AuthProfileContext.Provider,
            { value: profile },
            createElement(
              MemoryRouter,
              { initialEntries: [route] },
              createElement(
                Routes,
                null,
                createElement(Route, {
                  path,
                  element: createElement(Component),
                })
              )
            )
          )
        )
      );
    const management = render(Companies, admin, '/companies');
    for (const text of [
      'إدارة الشركات',
      'إضافة شركة',
      'CompanyID',
      'MEDI',
      'ميدي فاينانس',
      'Medi Finance',
    ])
      assert.ok(management.includes(text), text);
    const forbidden = render(Companies, normal, '/companies');
    assert.match(forbidden, /ليس لديك صلاحية للوصول إلى هذه العملية/);
    assert.doesNotMatch(forbidden, /MEDI|إضافة شركة|CompanyID/);
    const companyBadge = render(CurrentCompany, normal, '/current');
    assert.match(companyBadge, /ميدي فاينانس/);
    assert.doesNotMatch(
      companyBadge,
      /987654321|CompanyID|<select|role="combobox"/
    );
    const AdminBadge = () =>
      createElement(Provider, { store }, createElement(CurrentCompany));
    assert.match(render(AdminBadge, admin, '/current'), /تبديل الشركة/);
    assert.doesNotMatch(companyBadge, /تبديل الشركة/);
    const adminCreate = render(UserPage, admin, '/users/new');
    assert.match(adminCreate, /نفس شركة المستخدم الحالي/);
    const normalCreate = render(UserPage, normal, '/users/new');
    assert.doesNotMatch(
      normalCreate,
      /نفس شركة المستخدم الحالي|name="companyID"/
    );
    const adminEdit = render(UserPage, admin, '/users/7', '/users/:id');
    assert.doesNotMatch(adminEdit, /نفس شركة المستخدم الحالي|name="companyID"/);
  } finally {
    client.clear();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
