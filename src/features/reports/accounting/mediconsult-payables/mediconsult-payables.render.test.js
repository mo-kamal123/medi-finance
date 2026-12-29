import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

test('payables shows every resizable column and filters without the page header; other tables remain unchanged', async () => {
  const prior = globalThis.localStorage;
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
    const { default: Page } = await server.ssrLoadModule(
      '/src/features/reports/accounting/mediconsult-payables/pages/mediconsult-payables-page.jsx'
    );
    const { default: Table } = await server.ssrLoadModule(
      '/src/shared/ui/table.jsx'
    );
    for (const lookup of [
      'governorates',
      'supplier-type',
      'supplier-category',
      'supplier-operation',
      'supplier-network',
    ])
      client.setQueryData(['lookups', lookup], []);
    client.setQueryData(['reports', 'mediconsult-payables', 1, 10, {}], {
      reportName: 'عنوان التقرير من الخادم',
      pageNumber: 1,
      pageSize: 10,
      totalCount: 1,
      totalPages: 1,
      data: [
        {
          governorate: 'القاهرة',
          supplierName: 'مورد تجريبي',
          BatchNumber: 'BATCH-001',
          batchDate: '2026-11-01',
          totalAmount: 500,
          netAmount: 450,
          paidAmount: 100,
          remainingAmount: 350,
          paymentStatus: 'PartiallyPaid',
          operation: 'تشغيل',
          category: 'تصنيف',
          network: 'شبكة',
          providerType: 'نوع',
        },
      ],
    });
    const html = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client },
        createElement(MemoryRouter, null, createElement(Page))
      )
    );
    assert.doesNotMatch(
      html,
      /<header\b|<h1\b|عنوان التقرير من الخادم|عرض التفاصيل|فلاتر إضافية/
    );
    assert.equal((html.match(/role="separator"/g) ?? []).length, 13);
    assert.equal((html.match(/scope="col"/g) ?? []).length, 13);
    assert.doesNotMatch(html, /إجمالي المبلغ/);
    assert.match(html, /aria-label="شريط تمرير الجدول العلوي"/);
    assert.match(html, /aria-label="الجدول وشريط التمرير السفلي"/);
    assert.match(html, /aria-label="تغيير عرض عمود المحافظة"/);
    assert.match(html, /aria-label="تغيير عرض عمود المورد"/);
    assert.match(html, /القاهرة/);
    assert.match(html, /مورد تجريبي/);
    assert.match(html, /BATCH-001/);
    for (const label of [
      'المورد',
      'حالة الدفع',
      'المحافظة',
      'التشغيل',
      'التصنيف',
      'اهميه الشبكه',
      'النوع',
    ])
      assert.ok(html.includes(label), label);
    const ordinary = renderToStaticMarkup(
      createElement(Table, {
        columns: [{ key: 'name', header: 'الاسم' }],
        data: [{ name: 'حساب' }],
        showColumnPicker: false,
      })
    );
    assert.doesNotMatch(
      ordinary,
      /role="separator"|<colgroup|table-layout:fixed/
    );
    assert.match(ordinary, /حساب/);
    assert.doesNotMatch(ordinary, /شريط تمرير الجدول العلوي/);
  } finally {
    client.clear();
    await server.close();
    if (prior === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prior;
  }
});
