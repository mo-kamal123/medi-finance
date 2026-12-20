export const isChequeVoided = (cheque = {}) => {
  if (
    cheque.isVoided === true ||
    cheque.isCancelled === true ||
    cheque.isCanceled === true
  )
    return true;
  return [cheque.statusNameAr, cheque.statusName, cheque.status].some((value) =>
    /^(void|voided|cancelled|canceled|ملغي|ملغى|ملغاة|تم الالغاء|تم الغاء|تم الغاء الشيك)$/.test(
      String(value ?? '')
        .trim()
        .toLowerCase()
        .replace(/[أإآ]/g, 'ا')
    )
  );
};

export const buildVoidChequePayload = ({
  reason,
  voidDate,
  bankAccountID,
  idempotencyKey,
}) => {
  const trimmedReason = String(reason ?? '').trim();
  if (!trimmedReason) throw new Error('أدخل سبب إلغاء الشيك');
  const date = String(voidDate ?? '').split('T')[0];
  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  )
    throw new Error('اختر تاريخ إلغاء صحيحًا');
  const account =
    bankAccountID === '' || bankAccountID == null
      ? null
      : Number(bankAccountID);
  if (account !== null && (!Number.isSafeInteger(account) || account <= 0))
    throw new Error('اختر حسابًا بنكيًا صحيحًا');
  if (!String(idempotencyKey ?? '').trim())
    throw new Error('تعذر تجهيز طلب الإلغاء');
  return {
    reason: trimmedReason,
    voidDate: `${date}T00:00:00`,
    bankAccountID: account,
    idempotencyKey,
  };
};
