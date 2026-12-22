import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, Outlet } from 'react-router-dom';

const base = '/src/features/accounting/opening-balances/';
test('opening balance pages render real routes, disabled posted controls, and backend totals', async () => {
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
    const { default: Editor } = await server.ssrLoadModule(
      `${base}opening-batch-page.jsx`
    );
    const { default: List } = await server.ssrLoadModule(
      `${base}opening-batches-page.jsx`
    );
    client.setQueryData(
      ['invoices', 'financial-periods'],
      [{ financialPeriodID: 4, nameAr: 'الفترة 2027' }]
    );
    client.setQueryData(
      ['opening-balances', 'final-accounts'],
      [
        {
          accountID: 10,
          accountCode: '1010',
          nameAr: 'حساب اختبار',
          isActive: true,
          lockedInJournal: false,
          hasChildren: false,
        },
      ]
    );
    const render = (
      Page,
      path,
      route,
      permissions = {
        OpeningBalances: { View: true, Create: true, Edit: true, Post: true },
      }
    ) =>
      renderToStaticMarkup(
        createElement(
          QueryClientProvider,
          { client },
          createElement(
            MemoryRouter,
            { initialEntries: [route] },
            createElement(
              Routes,
              null,
              createElement(
                Route,
                { element: createElement(Outlet, { context: permissions }) },
                createElement(Route, { path, element: createElement(Page) })
              )
            )
          )
        )
      );
    const fresh = render(
      Editor,
      '/opening-balance-batches/new',
      '/opening-balance-batches/new'
    );
    assert.match(fresh, /حساب اختبار/);
    assert.match(fresh, /تظهر الإجماليات بعد حفظ المسودة/);
    const labels = [
      'الحسابات العامة',
      'العملاء والبوالص',
      'الموردون والباتشات',
      'البنوك',
      'الصناديق',
      'الشيكات القائمة',
    ];
    const positions = labels.map((label) => fresh.indexOf(label));
    assert.ok(
      positions.every(
        (position, index) =>
          position > -1 && (index === 0 || position > positions[index - 1])
      )
    );
    const posted = {
      batchID: 7,
      batchNumber: 'OB-7',
      financialPeriodID: 4,
      openingDate: '2027-01-01',
      status: 'Posted',
      totalDebit: 120,
      totalCredit: 120,
      difference: 0,
      journalEntryID: 99,
      journalEntryNumber: 'JE-99',
      lines: [
        {
          accountID: 10,
          openingDebit: 120,
          openingCredit: 0,
          accountNameAr: 'حساب محفوظ',
        },
      ],
    };
    client.setQueryData(['opening-balances', 'batch', '7'], posted);
    const saved = render(
      Editor,
      '/opening-balance-batches/:id',
      '/opening-balance-batches/7'
    );
    assert.match(saved, /هذه الدفعة مرحّلة ومقفلة للتعديل والحذف/);
    assert.match(saved, /href="\/entries\/99"/);
    assert.doesNotMatch(saved, />Validate</);
    assert.doesNotMatch(saved, />Approve</);
    assert.doesNotMatch(saved, />Post</);
    assert.doesNotMatch(saved, /inputmode="decimal"/);
    client.setQueryData(['opening-balances', 'batches', ''], [posted]);
    const listing = render(
      List,
      '/opening-balance-batches',
      '/opening-balance-batches'
    );
    assert.match(listing, /OB-7/);
    assert.match(listing, /href="\/opening-balance-batches\/7"/);
    assert.match(listing, /JE-99/);
    assert.match(listing, /الفترة 2027/);
    assert.match(listing, /href="\/opening-balance-batches\/new"/);
    const reader = { OpeningBalances: { View: true } };
    const readerListing = render(
      List,
      '/opening-balance-batches',
      '/opening-balance-batches',
      reader
    );
    assert.doesNotMatch(readerListing, /href="\/opening-balance-batches\/new"/);
    const readerEditor = render(
      Editor,
      '/opening-balance-batches/new',
      '/opening-balance-batches/new',
      reader
    );
    assert.doesNotMatch(readerEditor, /inputmode="decimal"/);
    const { BatchActions } = await server.ssrLoadModule(
      `${base}opening-balance-ui.jsx`
    );
    const ActionPage = () =>
      createElement(BatchActions, {
        batch: { batchID: 9, status: 'Validated', difference: 0 },
        onAction: () => {},
      });
    const buttonDisabled = (html, label) => {
      const button = [
        ...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g),
      ].find((match) => match[2].includes(label));
      assert.ok(button, label);
      return /\sdisabled(?:=|\s|$)/.test(button[1]);
    };
    for (const [rights, validateDisabled, approveDisabled] of [
      [{ View: true }, true, true],
      [{ View: true, Edit: true }, false, true],
      [{ View: true, Post: true }, true, false],
    ]) {
      const html = render(ActionPage, '/actions', '/actions', {
        OpeningBalances: rights,
      });
      assert.equal(buttonDisabled(html, 'Validate'), validateDisabled);
      assert.equal(buttonDisabled(html, 'Approve'), approveDisabled);
    }
  } finally {
    client.clear();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
