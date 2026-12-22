export const normalizeJournalTypes = (response) => {
  if (response?.success === false)
    throw Object.assign(
      new Error(response.message || 'تعذر تحميل أنواع القيود'),
      { response: { data: response } }
    );
  if (response?.data != null) return normalizeJournalTypes(response.data);
  const types = Array.isArray(response)
    ? response
    : (response?.items ?? response?.types ?? response?.journalTypes);
  if (!Array.isArray(types)) throw new Error('تعذر قراءة أنواع القيود');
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
      label:
        typeof type === 'string'
          ? type
          : type.nameAr ||
            type.displayNameAr ||
            type.label ||
            type.displayName ||
            type.nameEn ||
            type.name ||
            String(value),
    };
    unique.set(option.value, option);
  }
  return [...unique.values()];
};
