import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';

const payload = {
  companyId: 1,
  companyName: 'ميدي كونسلت',
  companyNameEn: 'MediConsult',
  fullName: 'Ahmed Ali',
  greetingAr: 'صباح الخير',
  period: {
    fromDate: '2026-11-01T00:00:00',
    toDate: '2026-11-30T00:00:00',
    previousFromDate: '2026-10-02T00:00:00',
    previousToDate: '2026-10-31T00:00:00',
  },
  totalRevenue: {
    value: 125430,
    previousValue: 111493.33,
    changePercentage: 12.5,
  },
  totalExpenses: {
    value: 89200,
    previousValue: 94092.83,
    changePercentage: -5.2,
  },
  netProfit: { value: 36230, previousValue: 17400.5, changePercentage: 108.21 },
  accounts: { total: 1247, createdInPeriod: 24 },
  quickActions: [
    {
      name: 'شجرة الحسابات',
      description: 'إدارة الحسابات',
      url: '/accounts-tree',
    },
    { name: 'القيود اليومية', url: '/entries' },
    { name: 'External', url: '//example.com/entries' },
  ],
  canViewActivities: true,
  recentActivities: [
    {
      id: 150,
      actorName: 'أحمد',
      actionName: 'أنشأ',
      entityName: 'قيد يومية',
      message: 'أحمد أنشأ قيد يومية رقم JRN-001',
      createdAt: '2026-11-30T10:00:00+00:00',
    },
  ],
};

test('home dashboard API and rendering respect the response and permissions', async () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null };
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
  });
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        retry: false,
        retryOnMount: false,
        gcTime: Infinity,
      },
    },
  });
  try {
    const { getHomeDashboard } = await server.ssrLoadModule(
      '/src/features/dashboard/dashboard.api.js'
    );
    const { axiosInstance } = await server.ssrLoadModule(
      '/src/app/api/axiosInstance.js'
    );
    const requests = [];
    let response = payload;
    axiosInstance.defaults.adapter = async (config) => {
      requests.push(config);
      return {
        data: response,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const controller = new AbortController();
    assert.deepEqual(await getHomeDashboard(controller.signal), payload);
    assert.equal(requests[0].method, 'get');
    assert.equal(requests[0].url, '/dashboard/home');
    assert.equal(requests[0].signal, controller.signal);
    response = { data: payload };
    assert.deepEqual(await getHomeDashboard(), payload);
    response = null;
    await assert.rejects(getHomeDashboard(), /تعذر قراءة/);
    controller.abort();
    const count = requests.length;
    await assert.rejects(getHomeDashboard(controller.signal), {
      name: 'CanceledError',
    });
    assert.equal(requests.length, count);

    const { default: Home } = await server.ssrLoadModule(
      '/src/features/dashboard/pages/home.jsx'
    );
    const permissions = {
      Dashboard: { View: true },
      ChartOfAccounts: { View: true },
      Journal: { View: false },
    };
    const render = (access = permissions) =>
      renderToStaticMarkup(
        createElement(
          QueryClientProvider,
          { client },
          createElement(
            MemoryRouter,
            null,
            createElement(
              Routes,
              null,
              createElement(
                Route,
                { element: createElement(Outlet, { context: access }) },
                createElement(Route, {
                  path: '/',
                  element: createElement(Home),
                })
              )
            )
          )
        )
      );
    const key = ['dashboard', 'home'];
    assert.match(render(), /جاري تحميل لوحة التحكم/);
    client.setQueryData(key, payload);
    const html = render();
    for (const text of [
      'صباح الخير',
      'Ahmed Ali',
      'ميدي كونسلت',
      '125,430',
      '111,493.33',
      '89,200',
      '-5.2%',
      '+108.21%',
      '1,247',
      '+24',
      'JRN-001',
      '2026-11-30T10:00:00',
    ]) {
      assert.ok(html.includes(text), text);
    }
    assert.match(html, /href="\/accounts-tree"/);
    assert.doesNotMatch(html, /href="\/entries"|example\.com/);
    assert.match(html, /مقارنة بالفترة/);
    assert.match(html, /28\.88%/);
    assert.match(html, /طريقة عرض الأداء المالي/);
    assert.equal(
      (html.match(/<rect\b[^>]*class="dash-chart-(?:current|previous)"/g) ?? [])
        .length,
      6
    );
    const expenses = html.slice(
      html.indexOf('إجمالي المصروفات'),
      html.indexOf('صافي الربح')
    );
    assert.match(expenses, /bg-emerald-50 text-emerald-700/);

    const { default: i18n } = await server.ssrLoadModule(
      '/src/app/i18n/index.js'
    );
    await i18n.changeLanguage('en');
    const english = render();
    for (const text of [
      'Financial dashboard',
      'Total revenue',
      'Total expenses',
      'Net profit',
      'Period summary',
      'Financial performance view',
      'Quick actions',
      'Chart of accounts',
      'Manage accounts',
      'Recent activity',
      'EGP',
      'Hello, Ahmed Ali',
      'MediConsult',
      'Nov',
      'dir="ltr"',
      'JRN-001',
    ])
      assert.ok(english.includes(text), text);
    assert.doesNotMatch(
      english,
      /لوحة الأداء المالي|ج\.م|صباح الخير|href="\/entries"/
    );
    const workspace = render({
      Dashboard: { View: false },
      ChartOfAccounts: { View: true },
    });
    assert.match(workspace, /Your available sections|Chart of accounts/);
    assert.doesNotMatch(workspace, /125,430|JRN-001|Ahmed Ali/);
    client.setQueryData(key, { ...payload, recentActivities: [] });
    assert.match(render(), /No activity during this period/);
    await i18n.changeLanguage('ar');
    client.setQueryData(key, payload);
    assert.match(render(), /لوحة الأداء المالي/);

    client.setQueryData(key, { ...payload, canViewActivities: false });
    assert.doesNotMatch(render(), /النشاط الأخير|JRN-001/);
    client.setQueryData(key, {
      ...payload,
      recentActivities: [],
      quickActions: [],
      totalRevenue: { value: 0, previousValue: 0, changePercentage: 0 },
    });
    const empty = render();
    assert.match(empty, /لا توجد أنشطة/);
    assert.match(empty, /0%/);
    assert.doesNotMatch(empty, /الإجراءات السريعة|125,430/);
    assert.doesNotMatch(empty, /NaN|Infinity/);
    client.setQueryData(key, {
      ...payload,
      netProfit: { value: -500, previousValue: -1000, changePercentage: 50 },
    });
    const loss = render();
    assert.match(loss, /-500/);
    assert.doesNotMatch(loss, /NaN|Infinity|height="-/);

    client.setQueryData(key, payload);
    const restricted = render({
      Dashboard: { View: false },
      ChartOfAccounts: { View: true },
    });
    assert.match(restricted, /الأقسام المتاحة لك/);
    assert.doesNotMatch(restricted, /125,430|JRN-001|Ahmed Ali/);

    client.removeQueries({ queryKey: key });
    await assert.rejects(
      client.fetchQuery({
        queryKey: key,
        queryFn: () => Promise.reject(new Error('الخدمة غير متاحة')),
      })
    );
    assert.match(render(), /الخدمة غير متاحة/);
    assert.match(render(), /إعادة المحاولة/);
  } finally {
    client.clear();
    await server.close();
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
