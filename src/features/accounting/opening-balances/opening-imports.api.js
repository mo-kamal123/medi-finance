// Session-scoped backend contracts are deliberately not guessed here.
// Supply real transport methods when the backend publishes paths and schemas.
// A preview must be nonmutating; commit must use its server preview ID.
const operations = [
  'previewTrialBalance',
  'commitTrialBalance',
  'downloadTrialBalanceTemplate',
  'previewCustomers',
  'commitCustomers',
  'previewSuppliers',
  'commitSuppliers',
  'getReconciliation',
];
export const createOpeningImportsApi = (transport = {}) =>
  Object.freeze(
    Object.fromEntries(
      operations.map((operation) => [
        operation,
        Object.freeze({
          available: typeof transport[operation] === 'function',
          execute: (...args) => {
            if (typeof transport[operation] !== 'function')
              return Promise.reject(
                new Error('واجهة استيراد الجلسة غير متاحة من الخادم بعد')
              );
            return transport[operation](...args);
          },
        }),
      ])
    )
  );
export const openingImportsApi = createOpeningImportsApi();
