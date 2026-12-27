import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';

test('settings page and navigation enforce Accounts permissions and keep read-only settings visible', async () => {
  const prior = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
  });
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        retryOnMount: false,
        staleTime: Infinity,
        gcTime: Infinity,
      },
    },
  });
  try {
    const { default: Page } = await server.ssrLoadModule(
      '/src/features/accounting/company-account-settings/company-account-settings-page.jsx'
    );
    const { AuthProfileContext } = await server.ssrLoadModule(
      '/src/features/auth/auth-profile-context.js'
    );
    const { canViewRoute, filterNavigation } = await server.ssrLoadModule(
      '/src/features/auth/route-permissions.js'
    );
    const { links } = await server.ssrLoadModule(
      '/src/shared/utils/sidebar-data.js'
    );
    const key = ['company-account-settings', 'list'];
    const path = '/company-account-settings';
    const admin = { roles: ['Super Admin'] };
    const render = (rights = { View: true, Edit: true }, profile = {}) =>
      renderToStaticMarkup(
        createElement(
          QueryClientProvider,
          { client },
          createElement(
            AuthProfileContext.Provider,
            { value: profile },
            createElement(
              MemoryRouter,
              { initialEntries: [path] },
              createElement(
                Routes,
                null,
                createElement(
                  Route,
                  {
                    element: createElement(Outlet, {
                      context: { Accounts: rights },
                    }),
                  },
                  createElement(Route, { path, element: createElement(Page) })
                )
              )
            )
          )
        )
      );
    assert.match(render(), /جاري تحميل الإعدادات المحاسبية/);
    const items = [
      {
        purpose: 'Cash',
        nameAr: 'الصندوق',
        defaultCode: '120401010000',
        accountId: 6502,
        accountCode: '120401010000',
        accountName: 'خزينة الإدارة',
        isCustomized: false,
        isEditable: true,
        allowParent: false,
        accountType: 'Asset',
        updatedAt: '2026-11-30T10:00:00+00:00',
        updatedBy: 'أحمد',
      },
      {
        purpose: 'Cheque',
        nameAr: 'حساب الشيكات',
        accountId: 123,
        accountCode: '999',
        accountName: 'بنك الشركة',
        isCustomized: true,
        isEditable: false,
        allowParent: true,
      },
      {
        purpose: 'FuturePurpose',
        nameAr: 'إعداد جديد',
        accountId: null,
        isEditable: true,
      },
    ];
    client.setQueryData(key, { companyId: 99999, settings: items });
    const editor = render();
    assert.match(editor, /role="tablist"/);
    assert.equal((editor.match(/role="tab"/g) ?? []).length, 3);
    const panels = [
      ...editor.matchAll(/<section\b[^>]*role="tabpanel"[^>]*>/g),
    ].map((match) => match[0]);
    assert.equal(
      panels.filter((panel) => !panel.includes('hidden=""')).length,
      1
    );
    assert.ok(
      panels.find(
        (panel) =>
          panel.includes('settings-panel-cash') && !panel.includes('hidden=""')
      )
    );
    assert.ok(
      panels.find(
        (panel) =>
          panel.includes('settings-panel-banks') && panel.includes('hidden=""')
      )
    );
    for (const text of [
      'الإعدادات المحاسبية للشركة',
      'خزينة الإدارة',
      '120401010000',
      'الكود الافتراضي',
      'افتراضي',
      'مخصص',
      'آخر تحديث',
      'أحمد',
      'لم يتم تحديد حساب',
      'إعدادات أخرى',
      'هذا الإعداد للعرض فقط حاليًا',
      'العمليات الجديدة فقط',
      'حفظ التعديلات',
      'الأصول',
    ])
      assert.ok(editor.includes(text), text);
    assert.doesNotMatch(editor, /99999|CompanyID/);
    assert.match(
      editor,
      /disabled=""[^>]*aria-label="اختيار حساب: حساب الشيكات"/
    );
    const viewer = render({ View: true, Edit: false });
    assert.doesNotMatch(viewer, /حفظ التعديلات/);
    assert.match(viewer, /خزينة الإدارة/);
    assert.match(viewer, /صلاحيات حسابك تسمح بعرض الإعدادات فقط/);
    const denied = render({ View: false, Edit: true });
    assert.match(denied, /ليس لديك صلاحية/);
    assert.doesNotMatch(denied, /خزينة الإدارة|حفظ التعديلات/);
    assert.match(render({}, admin), /حفظ التعديلات/);
    assert.equal(canViewRoute({ Accounts: { View: true } }, path), true);
    assert.equal(
      canViewRoute({ ChartOfAccounts: { View: true } }, path),
      false
    );
    assert.equal(canViewRoute({}, path, admin), true);
    assert.equal(canViewRoute({ Accounts: { View: false } }, path), false);
    assert.equal(
      filterNavigation(links, { Accounts: { View: true } }).at(-1).link,
      path
    );
    assert.equal(
      filterNavigation(links, {}).some((g) => g.link === path),
      false
    );
    assert.equal(
      filterNavigation(links, {}, admin).at(-1).link,
      path
    );
    assert.equal(links.at(-1).sub, undefined);
    client.setQueryData(key, {
      settings: items.filter((item) => !item.isEditable),
    });
    assert.doesNotMatch(render(), /حفظ التعديلات/);
    client.setQueryData(key, { settings: [] });
    assert.match(render(), /لا توجد إعدادات محاسبية للشركة الحالية/);
    client.removeQueries({ queryKey: key });
    await assert.rejects(
      client.fetchQuery({
        queryKey: key,
        queryFn: () => Promise.reject(new Error('تعذر تحميل بيانات الشركة')),
      })
    );
    assert.match(render(), /تعذر تحميل بيانات الشركة/);
    assert.match(render(), /إعادة المحاولة/);
  } finally {
    client.clear();
    await server.close();
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  }
});
