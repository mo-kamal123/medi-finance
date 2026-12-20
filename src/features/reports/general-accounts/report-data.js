import { reportFieldLabels } from './report-catalog.js';

const labels = {
  ...reportFieldLabels,
  data: 'البيانات',
  items: 'البنود',
  results: 'النتائج',
  accounts: 'الحسابات',
  entries: 'القيود',
  journalEntries: 'القيود المحاسبية',
  transactions: 'الحركات',
  movements: 'الحركات',
  details: 'التفاصيل',
  lines: 'بنود القيد',
  children: 'الحسابات الفرعية',
  summary: 'الملخص',
  totals: 'الإجماليات',
  accountID: 'رقم الحساب',
  accountCode: 'كود الحساب',
  accountName: 'اسم الحساب',
  accountNameAr: 'اسم الحساب',
  accountNameEn: 'اسم الحساب بالإنجليزية',
  name: 'الاسم',
  nameAr: 'الاسم',
  nameEn: 'الاسم بالإنجليزية',
  description: 'البيان',
  descriptionAr: 'البيان',
  descriptionEn: 'البيان بالإنجليزية',
  debit: 'مدين',
  credit: 'دائن',
  debitAmount: 'مبلغ مدين',
  creditAmount: 'مبلغ دائن',
  totalDebit: 'إجمالي المدين',
  totalCredit: 'إجمالي الدائن',
  balance: 'الرصيد',
  amount: 'المبلغ',
  openingBalance: 'الرصيد الافتتاحي',
  closingBalance: 'الرصيد الختامي',
  netBalance: 'صافي الرصيد',
  openingDebit: 'افتتاحي مدين',
  openingCredit: 'افتتاحي دائن',
  closingDebit: 'ختامي مدين',
  closingCredit: 'ختامي دائن',
  totalOpeningDebit: 'إجمالي الافتتاحي المدين',
  totalOpeningCredit: 'إجمالي الافتتاحي الدائن',
  totalClosingDebit: 'إجمالي الختامي المدين',
  totalClosingCredit: 'إجمالي الختامي الدائن',
  aggregatedDebit: 'إجمالي المدين',
  aggregatedCredit: 'إجمالي الدائن',
  runningBalance: 'الرصيد المتحرك',
  totalAggregatedDebit: 'إجمالي المدين المجمع',
  totalAggregatedCredit: 'إجمالي الدائن المجمع',
  entryDate: 'تاريخ القيد',
  transactionDate: 'تاريخ الحركة',
  postingDate: 'تاريخ الترحيل',
  journalEntryID: 'رقم القيد',
  journalEntryId: 'رقم القيد',
  entryNumber: 'رقم القيد',
  statusName: 'الحالة',
  statusNameAr: 'الحالة',
  isPosted: 'مرحل',
  isBalanced: 'متوازن',
  financialPeriodNameAr: 'الفترة المالية',
  financialPeriodNameEn: 'الفترة المالية بالإنجليزية',
  costCenterName: 'مركز التكلفة',
  costCenterNameAr: 'مركز التكلفة',
  costCenterCode: 'كود مركز التكلفة',
  currencyCode: 'العملة',
  currencyNameAr: 'العملة',
  currencyId: 'العملة',
  exchangeRate: 'سعر الصرف',
  total: 'الإجمالي',
  totalBalance: 'إجمالي الرصيد',
  difference: 'الفرق',
  netIncome: 'صافي الدخل',
  netProfit: 'صافي الربح',
  operatingActivities: 'الأنشطة التشغيلية',
  investingActivities: 'الأنشطة الاستثمارية',
  financingActivities: 'الأنشطة التمويلية',
  netCashFromOperatingActivities: 'صافي النقد من الأنشطة التشغيلية',
  netCashFromInvestingActivities: 'صافي النقد من الأنشطة الاستثمارية',
  netCashFromFinancingActivities: 'صافي النقد من الأنشطة التمويلية',
  netCashFlow: 'صافي التدفقات النقدية',
  netChangeInCash: 'صافي التغير في النقدية',
  cashAtBeginning: 'النقدية في بداية الفترة',
  cashAtEnd: 'النقدية في نهاية الفترة',
  capital: 'رأس المال',
  retainedEarnings: 'الأرباح المحتجزة',
  dividends: 'توزيعات الأرباح',
  reserves: 'الاحتياطيات',
  totalEquity: 'إجمالي حقوق الملكية',
  changes: 'التغيرات',
  reports: 'التقارير',
  title: 'التقرير',
  titleAr: 'التقرير',
  reportName: 'اسم التقرير',
  reportNameAr: 'اسم التقرير',
  reportType: 'نوع التقرير',
  asOfDate: 'كما في تاريخ',
  closingDate: 'تاريخ الإقفال',
  closedAt: 'تاريخ الإقفال',
  closedBy: 'تم الإقفال بواسطة',
  reopenedAt: 'تاريخ إعادة الفتح',
  reopenedBy: 'أعيد الفتح بواسطة',
  reopenReason: 'سبب إعادة الفتح',
  isActive: 'نشط',
  isReopened: 'أعيد فتحه',
  closingEntries: 'قيود الإقفال',
  reopenHistory: 'سجل إعادة الفتح',
};

export const reportLabel = (key) =>
  labels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ');

export const isReportObject = (value) =>
  value !== null && typeof value === 'object';

// Hide transport/pagination fields, while retaining every report section and total.
const metadata = new Set([
  'success',
  'pageNumber',
  'pageSize',
  'totalPages',
  'totalCount',
  'hasNextPage',
  'hasPreviousPage',
]);
export const reportEntries = (value) =>
  Object.entries(value).filter(([key]) => !metadata.has(key));

export const getReportPagination = (response, pageNumber, pageSize) => {
  const payload = response?.data ?? response;
  const collection = Array.isArray(payload)
    ? payload
    : [
        payload?.items,
        payload?.entries,
        payload?.journalEntries,
        payload?.results,
        payload?.data,
      ].find(Array.isArray);
  const total = response?.totalCount ?? payload?.totalCount;
  const pages = response?.totalPages ?? payload?.totalPages;
  const hasNext = response?.hasNextPage ?? payload?.hasNextPage;
  return {
    total,
    hasNext:
      typeof hasNext === 'boolean'
        ? hasNext
        : pages != null
          ? pageNumber < Number(pages)
          : total != null
            ? pageNumber * pageSize < Number(total)
            : (collection?.length ?? 0) >= pageSize,
  };
};
