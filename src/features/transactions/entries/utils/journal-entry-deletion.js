export const canPermanentlyDeleteJournalEntry = (entry = {}) => {
  const names = [entry.statusName, entry.status]
    .filter(Boolean)
    .map((value) => String(value).trim().toLowerCase());
  if (
    entry.isPosted === true ||
    entry.isReversed === true ||
    names.some(
      (name) =>
        name === 'posted' ||
        name === 'مرحل' ||
        name.includes('reverse') ||
        name.includes('معكوس')
    )
  )
    return false;
  if (
    entry.statusID !== undefined &&
    entry.statusID !== null &&
    entry.statusID !== ''
  ) {
    return Number(entry.statusID) === 0;
  }
  return names.some((name) => name === 'draft' || name === 'مسودة');
};
