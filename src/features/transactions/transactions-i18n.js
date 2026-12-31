import i18n, { createInstance } from 'i18next';
import arabic from '../../app/i18n/locales/ar/transactions.json' with { type: 'json' };
import english from '../../app/i18n/locales/en/transactions.json' with { type: 'json' };

// Validation and payload helpers also run without the browser entry point.
const fallback = createInstance();
fallback.init({
  lng: 'ar',
  fallbackLng: 'ar',
  defaultNS: 'transactions',
  resources: { ar: { transactions: arabic } },
  initAsync: false,
  interpolation: { escapeValue: false },
});

export const transactionsT = (key, options) =>
  (i18n.isInitialized ? i18n : fallback).t(key, options);

export const transactionsDir = () =>
  i18n.resolvedLanguage === 'en' ? 'ltr' : 'rtl';

export const transactionName = (record, field = 'name') => {
  if (!record) return '';
  const preferred = i18n.resolvedLanguage === 'en' ? 'En' : 'Ar';
  const other = preferred === 'En' ? 'Ar' : 'En';
  return (
    record[`${field}${preferred}`] ||
    record[`${field}${other}`] ||
    record[field] ||
    ''
  );
};

// Recognized display labels only; API values and status comparisons stay intact.
const labelKeys = {
  DailyEntry: 'dailyEntry',
  ManualEntry: 'adjustmentEntry',
  ClosingEntry: 'closingEntry',
  Reversed: 'reversed',
  Pending: 'pending',
  Unposted: 'unposted',
  PartiallyPaid: 'partiallyPaid',
  Cash: 'cash',
  Treasury: 'inTreasury',
  Collected: 'collected',
  PromissoryNote: 'promissoryNote',
  BillOfExchange: 'billOfExchange',
  Draft: 'draft',
  draft: 'draft',
  مسودة: 'draft',
  Posted: 'posted',
  posted: 'posted',
  مرحل: 'posted',
  Paid: 'paid',
  paid: 'paid',
  مدفوعة: 'paid',
  مدفوع: 'paid',
  Overdue: 'overdue',
  overdue: 'overdue',
  متأخرة: 'overdue',
  Cancelled: 'cancelled',
  Canceled: 'cancelled',
  ملغي: 'cancelled',
  ملغى: 'cancelled',
  Deposit: 'deposit',
  Withdrawal: 'withdrawal',
  إيداع: 'deposit',
  سحب: 'withdrawal',
  Check: 'cheque',
  Cheque: 'cheque',
  شيك: 'cheque',
  BankTransfer: 'bankTransfer',
  'تحويل بنكي': 'bankTransfer',
};

const displayKeys = new Map(
  [arabic, english].flatMap((resource) =>
    Object.entries(resource.labels).map(([key, value]) => [
      value
        .trim()
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670]/g, ''),
      key,
    ])
  )
);

export const transactionLabel = (value) => {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '');
  const key = labelKeys[value] || displayKeys.get(normalized);
  return key ? transactionsT(`transactions:labels.${key}`) : value;
};
