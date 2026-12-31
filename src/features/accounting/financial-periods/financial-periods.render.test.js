import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { useForm } from 'react-hook-form';

test('management preserves period targets while entry forms use API types without period controls', async () => {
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
    const base = '/src/features/accounting/financial-periods/';
    const { default: Page } = await server.ssrLoadModule(
      `${base}financial-periods-page.jsx`
    );
    const { default: Header } = await server.ssrLoadModule(
      '/src/features/transactions/entries/components/journal-entry-header-fields.jsx'
    );
    client.setQueryData(
      ['financial-periods', 'list', ''],
      [
        {
          financialPeriodID: 4,
          nameAr: 'فترة مفتوحة',
          nameEn: 'Open period',
          periodType: 'Monthly',
          startDate: '2027-03-01',
          endDate: '2027-03-31',
          isActive: true,
          isClosed: false,
          createdByName: 'مستخدم الإنشاء',
          modifiedByName: 'مستخدم التعديل',
        },
        {
          financialPeriodID: 5,
          nameAr: 'فترة مقفلة',
          nameEn: 'Closed period',
          periodType: 'Annual',
          isActive: true,
          isClosed: true,
        },
        {
          financialPeriodID: 6,
          nameAr: 'فترة غير نشطة',
          nameEn: 'Inactive period',
          periodType: 'Custom',
          isActive: false,
          isClosed: false,
        },
      ]
    );
    client.setQueryData(
      ['journal-entry-types'],
      [{ value: 'ApiEntry', label: 'نوع من الخادم' }]
    );
    const render = (
      Component,
      rights = { View: true, Create: true, Edit: true }
    ) =>
      renderToStaticMarkup(
        createElement(
          QueryClientProvider,
          { client },
          createElement(
            MemoryRouter,
            { initialEntries: ['/financial-periods'] },
            createElement(
              Routes,
              null,
              createElement(
                Route,
                {
                  element: createElement(Outlet, {
                    context: { FinancialPeriods: rights },
                  }),
                },
                createElement(Route, {
                  path: '/financial-periods',
                  element: createElement(Component),
                })
              )
            )
          )
        )
      );
    const { default: i18n } = await server.ssrLoadModule(
      '/src/app/i18n/index.js'
    );
    const originalLanguage = i18n.language;
    await i18n.changeLanguage('ar');
    const html = render(Page);
    assert.match(html, /اسم الفترة/);
    assert.doesNotMatch(
      html,
      /اسم الفترة بالعربي|اسم الفترة بالإنجليزي|Open period/
    );
    await i18n.changeLanguage('en');
    const english = render(Page);
    assert.match(english, /Period name/);
    assert.match(english, /Open period/);
    assert.doesNotMatch(
      english,
      /فترة مفتوحة|Period name in Arabic|Period name in English/
    );
    await i18n.changeLanguage(originalLanguage);
    for (const text of [
      'فترة مفتوحة',
      'فترة مقفلة',
      'فترة غير نشطة',
      'سنوية',
      'شهرية',
      'مخصصة',
      'مستخدم الإنشاء',
      'مستخدم التعديل',
    ])
      assert.ok(html.includes(text), text);
    assert.equal((html.match(/aria-expanded="false"/g) ?? []).length, 4);
    assert.doesNotMatch(
      html,
      /period-editor-title|financial-periods\/\d+\/edit/
    );
    assert.match(html, /whitespace-nowrap/);
    const { default: FormPage } = await server.ssrLoadModule(
      base + 'financial-period-form-page.jsx'
    );
    client.setQueryData(['financial-periods', 'detail', '4'], {
      financialPeriodID: 4,
      nameAr: 'فترة مفتوحة',
      nameEn: 'Open period',
      periodType: 'Monthly',
      startDate: '2027-03-01',
      endDate: '2027-03-31',
      isActive: true,
      isClosed: false,
    });
    const renderForm = (
      path,
      rights = { View: true, Create: true, Edit: true }
    ) =>
      renderToStaticMarkup(
        createElement(
          QueryClientProvider,
          { client },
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
                    context: { FinancialPeriods: rights },
                  }),
                },
                ...['new', ':id', ':id/edit'].map((suffix) =>
                  createElement(Route, {
                    key: suffix,
                    path: '/financial-periods/' + suffix,
                    element: createElement(FormPage),
                  })
                )
              )
            )
          )
        )
      );
    const details = renderForm('/financial-periods/4');
    assert.match(details, /Open period/);
    assert.match(details, /<fieldset disabled=""/);
    assert.doesNotMatch(details, /<table/);
    const create = renderForm('/financial-periods/new');
    assert.match(create, /period-editor-title/);
    assert.doesNotMatch(create, /<fieldset disabled|<table/);
    const edit = renderForm('/financial-periods/4/edit');
    assert.match(edit, /Open period/);
    assert.doesNotMatch(edit, /<fieldset disabled|<table/);
    assert.match(
      renderForm('/financial-periods/new', { View: true }),
      /<fieldset disabled=""/
    );
    assert.match(
      renderForm('/financial-periods/4/edit', { View: true }),
      /<fieldset disabled=""/
    );
    const JournalHeader = () => {
      const form = useForm({
        defaultValues: {
          entryDate: '2027-03-15',
          journalType: 'ApiEntry',
          statusID: '0',
        },
      });
      return createElement(Header, {
        control: form.control,
        register: form.register,
        errors: {},
        statusOptions: [],
        currencyOptions: [],
        handleExchangeRateChange: () => {},
      });
    };
    const header = render(JournalHeader);
    assert.match(header, /نوع من الخادم/);
    assert.doesNotMatch(
      header,
      /name="financialPeriodID"|الفترة المالية|تلقائية حسب التاريخ/
    );
  } finally {
    client.clear();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
