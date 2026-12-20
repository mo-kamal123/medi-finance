const dates = ['fromDate', 'toDate'];
const bankingReport = {
  groupTitle: 'التقارير البنكية',
  resetOnChange: { bankId: ['bankAccountId'] },
};

export const additionalBankReports = [
  {
    ...bankingReport,
    id: 'bank-deposits-report',
    title: 'الإيداعات البنكية',
    resource: 'BankStatement',
    endpoint: '/bank-reports/outstanding-deposits',
    fields: ['bankAccountId', 'asOfDate'],
    primaryFields: ['bankAccountId', 'asOfDate'],
    paginated: true,
    modeField: 'reportType',
    defaultMode: 'Outstanding',
    modes: [
      { value: 'Outstanding', label: 'الإيداعات المعلقة' },
      {
        value: 'Slip',
        label: 'إشعار الإيداع',
        endpoint: '/bank-reports/deposit-slip',
        fields: ['bankAccountId', ...dates],
        primaryFields: ['bankAccountId', ...dates],
        required: ['bankAccountId'],
        paginated: false,
      },
    ],
  },
  {
    ...bankingReport,
    id: 'bank-journals-report',
    title: 'يوميات البنك',
    resource: 'BankTransactionsReport',
    endpoint: '/bank-reports/payment-journal',
    fields: ['bankId', ...dates, 'bankAccountId'],
    primaryFields: ['bankId', ...dates],
    paginated: true,
    modeField: 'reportType',
    defaultMode: 'Payments',
    modes: [
      { value: 'Payments', label: 'يومية مدفوعات البنك' },
      {
        value: 'Receipts',
        label: 'يومية مقبوضات البنك',
        endpoint: '/bank-reports/receipt-journal',
      },
    ],
  },
  {
    ...bankingReport,
    id: 'bank-cash-position-report',
    title: 'تقرير الموقف النقدي',
    resource: 'BankBalances',
    endpoint: '/bank-reports/cash-position',
    fields: ['asOfDate', 'financialPeriodId', 'currencyId'],
    primaryFields: ['asOfDate', 'financialPeriodId'],
  },
  {
    ...bankingReport,
    id: 'bank-reconciliation-differences-report',
    title: 'فروق التسوية البنكية',
    resource: 'BankReconciliation',
    endpoint: '/bank-reports/reconciliation-differences',
    fields: ['bankAccountId', ...dates],
    primaryFields: ['bankAccountId', ...dates],
    paginated: true,
  },
];
