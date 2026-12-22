import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { useForm } from 'react-hook-form';

test('management displays server periods and operations display noneditable date-derived periods', async () => {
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
    const { default: Field } = await server.ssrLoadModule(
      `${base}resolved-financial-period.jsx`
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
    client.setQueryData(['financial-periods', 'resolve', '2027-03-15'], {
      financialPeriodID: 4,
      nameAr: 'فترة تلقائية من الخادم',
    });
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
    const html = render(Page);
    for (const text of [
      'فترة مفتوحة',
      'فترة مقفلة',
      'فترة غير نشطة',
      'سنوية',
      'شهرية',
      'مخصصة',
      'مستخدم الإنشاء',
      'مستخدم التعديل',
      'عرض',
      'تعديل',
      'إقفال',
      'إعادة فتح',
    ])
      assert.ok(html.includes(text), text);
    const reader = render(Page, { View: true });
    const editButtons = [
      ...reader.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g),
    ].filter((match) =>
      ['تعديل', 'إقفال', 'إعادة فتح'].some((text) => match[2] === text)
    );
    assert.ok(editButtons.length > 0);
    assert.ok(
      editButtons.every((match) => /\sdisabled(?:=|\s|$)/.test(match[1]))
    );
    const AutoField = () => createElement(Field, { date: '2027-03-15' });
    const automatic = render(AutoField);
    assert.match(automatic, /فترة تلقائية من الخادم/);
    assert.doesNotMatch(automatic, /<select|role="combobox"/);
    const NewDateField = () => createElement(Field, { date: '2027-04-15' });
    assert.doesNotMatch(render(NewDateField), /فترة تلقائية من الخادم/);
    const InvalidField = () => createElement(Field, { date: '2027-02-30' });
    assert.match(render(InvalidField), /role="alert"/);
    const JournalHeader = () => {
      const form = useForm({
        defaultValues: {
          entryDate: '2027-03-15',
          journalType: 'DailyEntry',
          statusID: '0',
        },
      });
      return createElement(Header, {
        control: form.control,
        register: form.register,
        errors: {},
        periodDate: '2027-03-15',
        statusOptions: [],
        currencyOptions: [],
        handleExchangeRateChange: () => {},
      });
    };
    const header = render(JournalHeader);
    assert.match(header, /فترة تلقائية من الخادم/);
    assert.doesNotMatch(header, /name="financialPeriodID"|اختر الفترة المالية/);
  } finally {
    client.clear();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
