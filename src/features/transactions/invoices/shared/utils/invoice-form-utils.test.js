import assert from 'node:assert/strict';
import test from 'node:test';
import { applyInvoiceTaxes, calculateTotals } from './invoice-form-utils.js';
import {
  buildInvoicePayload,
  defaultValues,
} from './mapInvoiceToFormValues.js';
import { invoiceSchema } from '../validation/invoice.validation.js';

const details = [
  {
    productServiceID: '1',
    quantity: '2',
    unitPrice: '100',
    discountPercentage: '0',
    taxPercentage: '0',
    isTaxable: true,
  },
  {
    productServiceID: '2',
    quantity: '1',
    unitPrice: '100',
    discountPercentage: '0',
    taxPercentage: '0',
    isTaxable: false,
  },
];

test('VAT and withholding apply only to enabled services and agree with submitted totals', () => {
  const data = invoiceSchema.parse({
    ...defaultValues,
    invoiceNumber: 'INV-1',
    invoiceTypeID: '1',
    customerID: '1',
    financialPeriodID: '1',
    details,
    taxes: [
      { type: 'vat', rate: '14' },
      { type: 'withholding', rate: '1' },
    ],
  });
  const applied = applyInvoiceTaxes(data.details, data.taxes);
  assert.equal(applied.taxAmount, 26);
  assert.deepEqual(applied.taxAmounts, [28, -2]);
  assert.deepEqual(
    applied.details.map((row) => row.taxPercentage),
    ['13', '0']
  );
  assert.deepEqual(calculateTotals(applied.details, 0, applied.taxAmount), {
    totalAmount: 300,
    totalDiscounts: 0,
    netAmount: 326,
  });
  const payload = buildInvoicePayload({ ...data, ...applied });
  assert.equal(payload.taxAmount, 26);
  assert.equal(payload.details[0].taxPercentage, 13);
  assert.equal(payload.details[1].taxPercentage, 0);
  assert.equal('isTaxable' in payload.details[0], false);
});

test('each tax direction can override its type and changes the displayed amount and payload', () => {
  const taxes = [
    { type: 'vat', rate: '14', direction: 'decrease' },
    { type: 'withholding', rate: '1', direction: 'increase' },
  ];
  const parsed = invoiceSchema.parse({
    ...defaultValues,
    invoiceNumber: 'INV-2',
    invoiceTypeID: '1',
    customerID: '1',
    financialPeriodID: '1',
    details,
    taxes,
  });
  const applied = applyInvoiceTaxes(parsed.details, parsed.taxes);
  assert.deepEqual(applied.taxAmounts, [-28, 2]);
  assert.equal(applied.taxAmount, -26);
  assert.equal(
    calculateTotals(applied.details, 0, applied.taxAmount).netAmount,
    274
  );
  const payload = buildInvoicePayload({ ...parsed, ...applied });
  assert.equal(payload.taxAmount, -26);
  assert.equal(payload.details[0].taxPercentage, -13);
  assert.equal(payload.details[1].taxPercentage, 0);
  assert.equal('taxAmounts' in payload, false);
});

test('displayed amounts update with taxable quantities, edited rates and disabled services', () => {
  const taxes = [{ type: 'vat', rate: '12.5', direction: 'decrease' }];
  assert.deepEqual(applyInvoiceTaxes(details, taxes).taxAmounts, [-25]);
  assert.deepEqual(
    applyInvoiceTaxes([{ ...details[0], quantity: '3' }], taxes).taxAmounts,
    [-37.5]
  );
  assert.deepEqual(
    applyInvoiceTaxes(
      details.map((row) => ({ ...row, isTaxable: false })),
      taxes
    ).taxAmounts,
    [0]
  );
});

test('removing taxes, editing rates and switching services off recalculate tax', () => {
  assert.equal(applyInvoiceTaxes(details, []).taxAmount, 0);
  assert.equal(
    applyInvoiceTaxes(details, [{ type: 'vat', rate: '10' }]).taxAmount,
    20
  );
  assert.equal(
    applyInvoiceTaxes(
      details.map((row) => ({ ...row, isTaxable: false })),
      [{ type: 'vat', rate: '14' }]
    ).taxAmount,
    0
  );
  assert.equal(
    applyInvoiceTaxes(details, [{ type: 'withholding', rate: '1' }]).taxAmount,
    -2
  );
});

test('tax configuration rejects missing types and invalid rates', () => {
  const valid = {
    ...defaultValues,
    invoiceNumber: 'INV-1',
    invoiceTypeID: '1',
    customerID: '1',
    financialPeriodID: '1',
    details,
  };
  for (const tax of [
    { type: '', rate: '14' },
    { type: 'vat', rate: '' },
    { type: 'vat', rate: '-1' },
    { type: 'vat', rate: '101' },
    { type: 'vat', rate: 'Infinity' },
    { type: 'vat', rate: '14', direction: 'invalid' },
  ]) {
    assert.equal(
      invoiceSchema.safeParse({ ...valid, taxes: [tax] }).success,
      false
    );
  }
});
