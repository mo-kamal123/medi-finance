import { transactionsT } from '../../transactions-i18n.js';
const BATCH_DISCOUNT_FIELDS = [
  {
    key: 'medicalDiscount',
    get label() {
      return transactionsT('transactions:labels.medicalDiscount');
    },
  },
  {
    key: 'technicalDiscount',
    get label() {
      return transactionsT('transactions:labels.technicalDiscount');
    },
  },
  {
    key: 'contractPriceDifferences',
    get label() {
      return transactionsT('transactions:labels.contractPriceDifferences');
    },
  },
  {
    key: 'copaymentAndDiscountDifferences',
    get label() {
      return transactionsT(
        'transactions:labels.copaymentAndDiscountDifferences'
      );
    },
  },
];
export const DISCOUNT_SOURCE_OPTIONS = [
  {
    value: 'netAmount',
    get label() {
      return transactionsT('transactions:labels.net');
    },
  },
  {
    value: 'beforeCopayment',
    get label() {
      return transactionsT('transactions:labels.beforeCopayment');
    },
  },
];
const FINANCE_DISCOUNTS = [
  {
    type: 1,
    get label() {
      return transactionsT('transactions:labels.administrativeFees');
    },
    name: 'مصاريف إدارية',
  },
  {
    type: 2,
    get label() {
      return transactionsT('transactions:labels.withholdingTax');
    },
    name: 'خصم منبع',
  },
];
export const initializeDiscountRows = (
  batchDiscounts,
  isEligibleForDiscounts = true
) =>
  isEligibleForDiscounts === false
    ? []
    : [
        ...BATCH_DISCOUNT_FIELDS.map(({ key, label }) => ({
          discountType: label,
          amount: Number(batchDiscounts?.[key]) || 0,
          isFinance: false,
        })),
        ...FINANCE_DISCOUNTS.map(({ type, label }) => ({
          discountType: label,
          type,
          amount: 0,
          isFinance: true,
          percentage: 0,
          source: 'netAmount',
        })),
      ];
export const buildFinanceDiscountPayload = (
  discounts,
  isEligibleForDiscounts = true
) =>
  (isEligibleForDiscounts === false ? [] : discounts)
    .filter((discount) => discount.isFinance)
    .map((discount) => ({
      name: FINANCE_DISCOUNTS.find(
        (definition) => definition.type === discount.type
      ).name,
      type: discount.type,
      percentage: Number(discount.percentage) || 0,
      source: discount.source === 'beforeCopayment' ? 2 : 1,
    }));
export const updateFinanceDiscount = (discount, field, value, bases) => {
  if (!discount.isFinance) return discount;
  const updated = {
    ...discount,
    [field]: value,
  };
  const base = Math.max(Number(bases[updated.source]) || 0, 0);
  if (field === 'amount') {
    updated.amount = value === '' ? '' : Math.max(Number(value) || 0, 0);
    updated.percentage =
      base > 0 ? Number(((Number(updated.amount) / base) * 100).toFixed(6)) : 0;
  } else if (field === 'percentage' || field === 'source') {
    updated.percentage =
      updated.percentage === ''
        ? ''
        : Math.max(Number(updated.percentage) || 0, 0);
    updated.amount = Number(
      ((base * Number(updated.percentage)) / 100).toFixed(2)
    );
  }
  return updated;
};
