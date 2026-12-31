import {
  transactionsT,
  transactionName,
  transactionLabel,
} from '../../transactions-i18n.js';
export const normalizeJournalTypes = (response) => {
  if (response?.success === false)
    throw Object.assign(
      new Error(
        response.message ||
          transactionsT('transactions:labels.unableToLoadEntryTypes')
      ),
      {
        response: {
          data: response,
        },
      }
    );
  if (response?.data != null) return normalizeJournalTypes(response.data);
  const types = Array.isArray(response)
    ? response
    : (response?.items ?? response?.types ?? response?.journalTypes);
  if (!Array.isArray(types))
    throw new Error(
      transactionsT('transactions:labels.unableToReadEntryTypes')
    );
  const unique = new Map();
  for (const type of types) {
    const value =
      typeof type === 'string'
        ? type
        : (type?.value ??
          type?.journalType ??
          type?.type ??
          type?.key ??
          type?.code ??
          type?.name ??
          type?.id);
    if (value == null || String(value).trim() === '') continue;
    const option = {
      value: String(value),
      get label() {
        return typeof type === 'string'
          ? transactionLabel(type)
          : transactionName({
              nameEn: type.nameEn || type.displayNameEn,
              nameAr: type.nameAr || type.displayNameAr,
              name: type.label || type.displayName || type.name,
            }) || String(value);
      },
    };
    unique.set(option.value, option);
  }
  return [...unique.values()];
};
