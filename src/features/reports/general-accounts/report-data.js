import { reportFieldLabels } from './report-catalog.js';
import {
  arabicReportHeader,
  isTechnicalReportField,
  reportKey,
} from '../../../shared/utils/report-presentation.js';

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
  closureID: 'رقم الإقفال',
  closureId: 'رقم الإقفال',
  closureType: 'نوع الإقفال',
  reason: 'السبب',
  closingJournalEntryID: 'رقم قيد الإقفال الداخلي',
  closingJournalEntryId: 'رقم قيد الإقفال الداخلي',
  closingJournalEntryNumber: 'رقم قيد الإقفال',
  openingJournalEntryID: 'رقم القيد الافتتاحي الداخلي',
  openingJournalEntryId: 'رقم القيد الافتتاحي الداخلي',
  openingJournalEntryNumber: 'رقم القيد الافتتاحي',
  openingBalanceJournalEntryID: 'رقم قيد الرصيد الافتتاحي الداخلي',
  openingBalanceJournalEntryNumber: 'رقم قيد الرصيد الافتتاحي',
  closingEntryNumber: 'رقم قيد الإقفال',
  openingEntryNumber: 'رقم القيد الافتتاحي',
  retainedEarningsAccountID: 'حساب الأرباح المحتجزة',
  financialPeriodID: 'الفترة المالية',
  nextFinancialPeriodID: 'الفترة المالية الجديدة',
  reopenHistory: 'سجل إعادة الفتح',
  supplierID: 'رقم المورد',
  supplierName: 'اسم المورد',
  supplierNameAr: 'اسم المورد',
  supplierNameEn: 'اسم المورد بالإنجليزية',
  supplierCode: 'كود المورد',
  providerName: 'اسم المورد',
  providerNameAr: 'اسم المورد',
  invoiceNumber: 'رقم الفاتورة',
  invoiceDate: 'تاريخ الفاتورة',
  dueDate: 'تاريخ الاستحقاق',
  netAmount: 'صافي المبلغ',
  paidAmount: 'المبلغ المسدد',
  remainingAmount: 'المبلغ المتبقي',
  paymentDate: 'تاريخ السداد',
  paymentNumber: 'رقم السداد',
  paymentMethod: 'طريقة السداد',
  invoices: 'الفواتير',
  suppliers: 'الموردون',
  payments: 'المدفوعات',
  proposal: 'مقترح السداد',
  taxAmount: 'قيمة الضريبة',
  taxRate: 'نسبة الضريبة',
  withholdingAmount: 'ضريبة الخصم والإضافة',
  vatAmount: 'ضريبة القيمة المضافة',
  taxableAmount: 'المبلغ الخاضع للضريبة',
  totalPurchases: 'إجمالي المشتريات',
  totalPayments: 'إجمالي المدفوعات',
  currentAmount: 'غير مستحق',
  overdueAmount: 'المبلغ المتأخر',
  ageDays: 'العمر بالأيام',
  daysOverdue: 'أيام التأخير',
  chequeNumber: 'رقم الشيك',
  bankName: 'البنك',
  bankNameAr: 'البنك',
  beneficiaryName: 'المستفيد',
  transferNumber: 'رقم التحويل',
  transferDate: 'تاريخ التحويل',
  depositDate: 'تاريخ الإيداع',
  depositNumber: 'رقم الإيداع',
  depositAmount: 'مبلغ الإيداع',
  deposits: 'الإيداعات',
  outstandingAmount: 'المبلغ المعلق',
  totalDeposits: 'إجمالي الإيداعات',
  statementBalance: 'رصيد كشف البنك',
  ledgerBalance: 'رصيد الدفاتر',
  reconciledBalance: 'الرصيد المسوى',
  unreconciledBalance: 'الرصيد غير المسوى',
  availableBalance: 'الرصيد المتاح',
  totalReceipts: 'إجمالي المقبوضات',
  differences: 'فروق التسوية',
  voidDate: 'تاريخ الإلغاء',
  voidReason: 'سبب الإلغاء',
  cheques: 'الشيكات',
  transactionNumber: 'رقم الحركة',
};

const normalizedLabels = Object.fromEntries(
  Object.entries(labels)
    .filter(([key]) => !/En$/.test(key))
    .map(([key, label]) => [reportKey(key.replace(/Ar$/, '')), label])
);
export const reportLabel = (key) =>
  labels[key] || normalizedLabels[reportKey(key)] || arabicReportHeader(key);

export const normalizeReportRecord = (record) => {
  const result = {};
  const rank = {};
  for (const [field, value] of Object.entries(record)) {
    let key = field.replace(/(?:Ar|En)$/, '');
    if (/^status(?:Name)?$/i.test(key)) key = 'status';
    if (/^currency(?:Code|Name)?$/i.test(key)) key = 'currency';
    let priority =
      value == null || value === ''
        ? -1
        : /Ar$/.test(field)
          ? 3
          : /En$/.test(field)
            ? 0
            : 1;
    if (
      key === 'status' &&
      /Name(?:Ar|En)?$/i.test(field) &&
      value != null &&
      value !== ''
    )
      priority += 2;
    if (!(key in result) || priority > rank[key]) {
      result[key] = value;
      rank[key] = priority;
    }
  }
  return result;
};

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
  Object.entries(normalizeReportRecord(value)).filter(
    ([key, item]) =>
      item != null &&
      item !== '' &&
      !metadata.has(key) &&
      !isTechnicalReportField(key, value)
  );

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
        payload?.details,
        payload?.suppliers,
        payload?.invoices,
        payload?.payments,
        payload?.transactions,
        payload?.deposits,
        payload?.differences,
        payload?.cheques,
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
