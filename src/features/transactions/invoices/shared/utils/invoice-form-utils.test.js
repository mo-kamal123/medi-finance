import assert from 'node:assert/strict';
import test from 'node:test';
import { applyInvoiceTaxes, calculateTotals } from './invoice-form-utils.js';
import {
  buildInvoicePayload,
  defaultValues,
  mapInvoiceToFormValues,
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

test('invoice descriptions load from either response field and survive saving', () => {
  for (const description of [
    { descriptionAr: 'وصف الفاتورة' },
    { description: 'وصف الفاتورة' },
  ]) {
    const form = mapInvoiceToFormValues({
      invoiceID: 1,
      invoiceDate: '2026-12-03',
      dueDate: '2026-12-03',
      details,
      ...description,
    });
    assert.equal(form.descriptionAr, 'وصف الفاتورة');
    assert.equal(buildInvoicePayload(form).descriptionAr, 'وصف الفاتورة');
  }
  assert.equal(mapInvoiceToFormValues({ invoiceID: 1 }).descriptionAr, '');
});

test('customer account invoices validate and submit the exact account code without customerID', () => {
  const data = invoiceSchema.parse({
    ...defaultValues,
    invoiceNumber: 'INV-ACCOUNT',
    invoiceTypeID: '1',
    customerAccountCode: '0120201010001',
    financialPeriodID: '1',
    details,
  });
  const payload = buildInvoicePayload(data);
  assert.equal(payload.customerAccountCode, '0120201010001');
  assert.equal(Object.hasOwn(payload, 'customerID'), false);
  assert.equal(payload.supplierID, null);
});

test('supplier invoices retain supplierID and do not send a customer account code', () => {
  const payload = buildInvoicePayload({
    ...defaultValues,
    supplierID: '42',
    details,
  }, { useInvoiceTaxes: false });
  assert.equal(payload.supplierID, 42);
  assert.equal(Object.hasOwn(payload, 'customerAccountCode'), false);
});

test('VAT and withholding apply only to enabled services and agree with submitted totals', () => {
  const data = invoiceSchema.parse({
    ...defaultValues,
    invoiceNumber: 'INV-1',
    invoiceTypeID: '1',
    customerID: '1',
    financialPeriodID: '1',
    details,
    taxes: [
      { taxID: '1', isAdded: true, rate: '14' },
      { taxID: '2', isAdded: false, rate: '1' },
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
  assert.deepEqual(payload.taxes, [
    { taxID: 1, rate: 14, isAdded: true },
    { taxID: 2, rate: 1, isAdded: false },
  ]);
  assert.equal('taxPercentage' in payload.details[0], false);
  assert.equal(payload.details[1].isTaxable, false);
  assert.equal(payload.details[0].isTaxable, true);
});

test('each tax direction can override its type and changes the displayed amount and payload', () => {
  const taxes = [
    { taxID: '1', rate: '14', isAdded: false },
    { taxID: '2', rate: '1', isAdded: true },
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
  assert.equal(payload.taxes[0].isAdded, false);
  assert.equal('taxAmount' in payload, false);
  assert.equal(payload.details[1].isTaxable, false);
  assert.equal('taxAmounts' in payload, false);
});

test('displayed amounts update with taxable quantities, edited rates and disabled services', () => {
  const taxes = [{ taxID: '1', rate: '12.5', isAdded: false }];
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
    applyInvoiceTaxes(details, [{ taxID: '1', isAdded: true, rate: '10' }])
      .taxAmount,
    20
  );
  assert.equal(
    applyInvoiceTaxes(
      details.map((row) => ({ ...row, isTaxable: false })),
      [{ taxID: '1', isAdded: true, rate: '14' }]
    ).taxAmount,
    0
  );
  assert.equal(
    applyInvoiceTaxes(details, [{ taxID: '2', isAdded: false, rate: '1' }])
      .taxAmount,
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
    { taxID: '', isAdded: true, rate: '14' },
    { taxID: '1', isAdded: true, rate: '' },
    { taxID: '1', isAdded: true, rate: '-1' },
    { taxID: '1', isAdded: true, rate: '101' },
    { taxID: '1', isAdded: true, rate: 'Infinity' },
    { taxID: '1', rate: '14', isAdded: 'invalid' },
  ]) {
    assert.equal(
      invoiceSchema.safeParse({ ...valid, taxes: [tax] }).success,
      false
    );
  }
});

test('saved tax IDs, custom rates, directions and taxable flags survive editing', () => {
  const invoice = {
    invoiceNumber: 'INV-202611-0004',
    invoiceDate: '2026-11-29T00:00:00',
    dueDate: '2026-12-29T00:00:00',
    invoiceTypeID: 1,
    customerID: 165,
    financialPeriodID: 4,
    taxes: [
      { taxID: 1, rate: 14, isAdded: true },
      { taxID: 3, rate: 1, isAdded: false },
    ],
    details: [
      {
        invoiceDetailID: 11,
        productServiceID: 82,
        quantity: 1,
        unitPrice: 10000,
        discountPercentage: 0,
        isTaxable: true,
      },
      {
        invoiceDetailID: 12,
        productServiceID: 83,
        quantity: 1,
        unitPrice: 500,
        discountPercentage: 0,
        isTaxable: false,
      },
    ],
  };
  const parsed = invoiceSchema.parse(mapInvoiceToFormValues(invoice));
  const payload = buildInvoicePayload(parsed, { isEditMode: true });
  assert.deepEqual(payload.taxes, invoice.taxes);
  assert.deepEqual(payload.details, invoice.details);
  assert.equal(applyInvoiceTaxes(parsed.details, parsed.taxes).taxAmount, 1300);
  assert.equal(calculateTotals(parsed.details, 0, 1300).netAmount, 11800);
});

test('taxable base preserves line discounts', () => {
  const applied = applyInvoiceTaxes(
    [{ ...details[0], discountPercentage: '10' }],
    [{ taxID: 1, rate: 14, isAdded: true }]
  );
  assert.equal(applied.taxAmount, 25.2);
  assert.equal(applied.details[0].discountPercentage, '10');
});
