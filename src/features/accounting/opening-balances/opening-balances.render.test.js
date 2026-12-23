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
    assert.doesNotMatch(fresh, /حساب اختبار/);
    assert.match(fresh, /إعداد الأرصدة الافتتاحية/);
    assert.match(fresh, /رفع ميزان المراجعة Excel/);
    assert.match(fresh, /تحميل نموذج الميزان/);
    assert.doesNotMatch(fresh, /رقم الجلسة|inputmode="decimal"/);
    assert.match(fresh, /بانتظار واجهات الخادم/);
    const labels = [
      'ميزان المراجعة',
      'العملاء والبوالص',
      'الموردون والباتشات',
      'المراجعة والترحيل',
    ];
    const positions = labels.map((label) => fresh.indexOf(label));
    assert.ok(
      positions.every(
        (position, index) =>
          position > -1 && (index === 0 || position > positions[index - 1])
      )
    );
    const { default: Stage } = await server.ssrLoadModule(
      base + 'opening-session-stages.jsx'
    );
    const { default: Review } = await server.ssrLoadModule(
      base + 'opening-review.jsx'
    );
    const { default: Manual } = await server.ssrLoadModule(
      base + 'opening-manual-line.jsx'
    );
    const StageCustomers = () =>
      createElement(Stage, {
        step: 1,
        lines: [
          {
            accountID: 120,
            customerID: 5,
            customerPolicyID: 8,
            policyNameAr: 'Domty - 2163-153',
            customerNameAr: 'Domty',
            openingDebit: 25,
            sourceName: 'استيراد العملاء',
          },
        ],
        canAdd: false,
      });
    const customersHtml = render(
      StageCustomers,
      '/customers-stage',
      '/customers-stage'
    );
    assert.match(customersHtml, /Domty - 2163-153/);
    assert.match(customersHtml, /حساب الترحيل/);
    assert.match(customersHtml, /رفع تفاصيل العملاء والبوالص/);
    const StageSuppliers = () =>
      createElement(Stage, {
        step: 2,
        lines: [],
        batch: {
          supplierLines: [
            {
              supplierNameAr: 'مورد محفوظ',
              batchNumber: 'SUP-15',
              batchAmount: 100,
              paidAmount: 20,
              remainingAmount: 80,
              openingCredit: 80,
              importStatus: 'تم الربط',
            },
          ],
        },
        canAdd: false,
      });
    const supplierHtml = render(
      StageSuppliers,
      '/suppliers-stage',
      '/suppliers-stage'
    );
    assert.match(supplierHtml, /SUP-15/);
    assert.match(supplierHtml, /المتبقي/);
    assert.match(supplierHtml, /تم الربط/);
    const ReviewPage = () =>
      createElement(Review, {
        batch: {
          reconciliation: {
            trialBalanceDebit: 900,
            trialBalanceCredit: 900,
            difference: 0,
            customerTrialBalance: 100,
            customerDetails: 90,
            customerDifference: 10,
            supplierTrialBalance: 200,
            supplierDetails: 200,
            supplierDifference: 0,
            accountDifferences: [
              {
                accountNameAr: 'حساب غير مطابق',
                trialBalanceAmount: 100,
                detailAmount: 90,
                difference: 10,
                isMatched: false,
              },
            ],
          },
        },
      });
    const reviewHtml = render(ReviewPage, '/review', '/review');
    assert.match(reviewHtml, /فرق العملاء/);
    assert.match(reviewHtml, /غير مطابق/);
    assert.match(reviewHtml, /text-red-700/);
    assert.match(reviewHtml, /مجموع الموردين والباتشات/);
    client.setQueryData(
      ['opening-balances', 'manual', 'customers', '', 1],
      [
        {
          accountID: 120,
          customerID: 5,
          customerPolicyID: 8,
          accountNameAr: 'Domty - 2163-153',
          clientName: 'generic customer name',
        },
        {
          accountID: 120,
          customerID: 5,
          customerPolicyID: 9,
          accountNameAr: 'Second policy',
        },
      ]
    );
    const CustomerModal = () =>
      createElement(Manual, {
        initialType: 'customers',
        form: { financialPeriodID: 4, openingDate: '2027-01-01' },
        onAdd: () => {},
        onClose: () => {},
      });
    const modalHtml = render(CustomerModal, '/manual', '/manual');
    assert.match(modalHtml, /role="dialog"/);
    assert.match(modalHtml, /Domty - 2163-153/);
    assert.match(modalHtml, /Second policy/);
    assert.doesNotMatch(modalHtml, /generic customer name/);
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
    assert.match(saved, /هذه الجلسة مرحّلة ومقفلة للتعديل والحذف/);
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
        batch: {
          batchID: 9,
          status: 'Validated',
          difference: 0,
          reconciliation: {
            trialBalanceDebit: 100,
            trialBalanceCredit: 100,
            customerTrialBalance: 20,
            customerDetails: 20,
            customerDifference: 0,
            supplierTrialBalance: 30,
            supplierDetails: 30,
            supplierDifference: 0,
          },
        },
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
      assert.equal(buttonDisabled(html, 'التحقق'), validateDisabled);
      assert.equal(buttonDisabled(html, 'اعتماد'), approveDisabled);
    }
  } finally {
    client.clear();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
