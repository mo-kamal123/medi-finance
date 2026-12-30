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
      summary: {
        batchesCount: 4,
        suppliersCount: 4,
        totalAmount: 4170,
        netAmount: 3943.4,
        paidAmount: 400,
        remainingAmount: 3543.4,
      },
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
          operation: 'A',
          category: 'SpecializedCenter',
          network: 'X',
          providerType: 'SpecializedCenter',
          supplierId: 5275,
          paymentMethod: 'تحويل بنكي',
          copayment: 0,
          technicalDiscount: 0,
          earnedDiscount: 0,
          taxDeduction: 12,
          administrativeDeduction: 20,
          amountDue: 368,
          amountDueRemaining: 368,
          totalBeforeCopayment: 400,
          batchDiscounts: {
            medicalDiscount: 1.25,
            technicalDiscount: 2.5,
            contractPriceDifferences: 3.75,
            copaymentAndDiscountDifferences: 4.5,
          },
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
    assert.equal((html.match(/role="separator"/g) ?? []).length, 21);
    assert.equal((html.match(/scope="col"/g) ?? []).length, 21);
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
      'المبلغ قبل التحمل',
      'التحمل',
      'خصم المراجعه الفنيه',
      'خصم التعاقد',
      'ضريبه',
      'المبلغ المستحق دفعه',
      'المدفوع',
      'المتبقي',
      'الحاله',
    ])
      assert.ok(html.includes(label), label);
    const tableHead = html.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/)[1];
    const headers = [
      ...tableHead.matchAll(
        /<span class="block truncate px-2">([^<]+)<\/span>/g
      ),
    ].map((match) => match[1]);
    for (const removed of [
      'المتبقي من المستحق',
      'خصم الباتش الطبي',
      'خصم الباتش الفني',
      'فروق أسعار التعاقد',
      'فروق التحمل والخصم',
    ])
      assert.ok(!headers.includes(removed), removed);
    const beforeCopayment = headers.indexOf('المبلغ قبل التحمل');
    assert.deepEqual(headers.slice(beforeCopayment + 1, beforeCopayment + 10), [
      'خصم التعاقد',
      'خصم المراجعه الفنيه',
      'التحمل',
      'ضريبه',
      'مصاريف اداريه',
      'المبلغ المستحق دفعه',
      'المدفوع',
      'المتبقي',
      'الحاله',
    ]);
    assert.deepEqual(headers.slice(-5), [
      'التشغيل',
      'التصنيف',
      'النوع',
      'طريقة السداد',
      'اهميه الشبكه',
    ]);
    const tableBody = html.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/)[1];
    const cells = [...tableBody.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(
      (match) => match[1]
    );
    assert.match(cells[5], /500\.00/);
    assert.doesNotMatch(cells[5], /450\.00/);
    assert.match(cells[11], /20\.00/);
    assert.match(cells[19], /تحويل بنكي/);
    assert.match(cells[20], /X/);
    const summary = html.match(
      /<section aria-label="ملخص التقرير"[^>]*>([\s\S]*?)<\/section>/
    )[1];
    for (const amount of ['4,170.00', '3,943.40', '400.00', '3,543.40'])
      assert.ok(summary.includes(amount), amount);
    assert.ok(
      html.indexOf('aria-label="ملخص التقرير"') < html.indexOf('id="payables-batch-number"')
    );
    for (const amount of ['0.00', '12.00', '368.00', '400.00'])
      assert.ok(html.includes(amount), amount);
    assert.doesNotMatch(html, /5275|\[object Object\]|undefined|NaN/);
    client.setQueryData(['reports', 'mediconsult-payables', 1, 10, {}], {
      pageNumber: 1,
      pageSize: 10,
      totalCount: 1,
      totalPages: 1,
      data: [
        {
          supplierName: 'بيانات بدون خصومات',
          governorate: 'N/A',
          batchDiscounts: null,
          paymentMethod: null,
        },
        { governorate: ' n/a ', supplierName: 'مورد بدون محافظة' },
      ],
    });
    const missingDiscounts = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client },
        createElement(MemoryRouter, null, createElement(Page))
      )
    );
    assert.match(missingDiscounts, /بيانات بدون خصومات/);
    const missingGovernorates = [
      ...missingDiscounts.matchAll(/<tr\b[^>]*>\s*<td\b[^>]*>([\s\S]*?)<\/td>/g),
    ];
    assert.equal(missingGovernorates.length, 2);
    for (const [, cell] of missingGovernorates) {
      assert.match(cell, />-<|^-$/);
      assert.doesNotMatch(cell, /n\/a/i);
    }
    assert.doesNotMatch(missingDiscounts, /aria-label="ملخص التقرير"/);
    assert.doesNotMatch(missingDiscounts, /\[object Object\]|undefined|NaN/);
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
