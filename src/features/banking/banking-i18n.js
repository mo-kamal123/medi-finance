import i18n, { createInstance } from 'i18next';
import arabic from '../../app/i18n/locales/ar/banking.json' with { type: 'json' };
import english from '../../app/i18n/locales/en/banking.json' with { type: 'json' };

// Validation and payload helpers can run without the browser entry point.
const fallback = createInstance();
fallback.init({
  lng: 'ar',
  fallbackLng: 'ar',
  defaultNS: 'banking',
  resources: { ar: { banking: arabic } },
  initAsync: false,
  interpolation: { escapeValue: false },
});

export const bankingT = (key, options) =>
  (i18n.isInitialized ? i18n : fallback).t(key, options);

export const bankingDir = () =>
  i18n.resolvedLanguage === 'en' ? 'ltr' : 'rtl';

export const bankingName = (record, field = 'name') => {
  if (!record) return '';
  const preferred = i18n.resolvedLanguage === 'en' ? 'En' : 'Ar';
  const other = preferred === 'En' ? 'Ar' : 'En';
  const capitalized = field[0].toUpperCase() + field.slice(1);
  return (
    record[`${field}${preferred}`] ||
    record[`${capitalized}${preferred}`] ||
    record[`${field}${other}`] ||
    record[`${capitalized}${other}`] ||
    record[field] ||
    record[capitalized] ||
    ''
  );
};

const normalize = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ');

const displayKeys = new Map(
  [arabic, english].flatMap((resource) =>
    Object.entries(resource).flatMap(([namespace, values]) =>
      Object.entries(values).map(([key, value]) => [
        normalize(value),
        `${namespace}.${key}`,
      ])
    )
  )
);

const codeKeys = {
  received: 'codes.received',
  undercollection: 'codes.underCollection',
  collected: 'codes.collected',
  issued: 'codes.issued',
  paid: 'codes.paid',
  rejected: 'codes.rejected',
  returned: 'codes.returned',
  voided: 'codes.voided',
  void: 'codes.voided',
  canceled: 'labels.cancelled',
  cancelled: 'labels.cancelled',
  receipt: 'labels.receipt',
  payment: 'labels.payment',
  draft: 'labels.draft',
  posted: 'labels.posted',
  reconciled: 'labels.reconciled',
  internal: 'labels.internalTransfer',
  external: 'labels.externalTransfer',
  customer: 'labels.customer',
  supplier: 'labels.supplier',
  inprogress: 'labels.inProgress',
  matched: 'labels.matched',
  adjusted: 'labels.adjusted',
  ignored: 'labels.ignored',
  unmatchedbanktransaction: 'labels.unmatchedBankTransaction',
  outstandingsystemtransaction: 'labels.pendingSystemTransaction',
  deposit: 'codes.deposit',
  withdrawal: 'codes.withdrawal',
  transferin: 'codes.transferIn',
  transferout: 'codes.transferOut',
  bankfees: 'codes.bankFees',
  interest: 'codes.interest',
  in: 'labels.incoming',
  out: 'labels.outgoing',
  incoming: 'labels.incoming',
  outgoing: 'labels.outgoing',
};

// Only display values are translated. Request parameters and workflow codes stay raw.
export const bankingLabel = (value) => {
  const normalized = normalize(value);
  const key = Object.hasOwn(codeKeys, normalized)
    ? codeKeys[normalized]
    : displayKeys.get(normalized);
  return key ? bankingT(`banking:${key}`) : value;
};
