import { useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import DateInput from '../../../../shared/ui/date-input';
import { BankAccountFilter } from '../../../../shared/ui/bank-filter-selects';
import { getErrorMessage } from '../../../../shared/lib/toast';
import { buildVoidChequePayload } from '../utils/void-cheque';

const localDate = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

const VoidChequeModal = ({ open, cheque, mutation, onClose }) => {
  const [reason, setReason] = useState('');
  const [voidDate, setVoidDate] = useState(localDate);
  const [bankAccountID, setBankAccountID] = useState(
    cheque.bankAccountID ?? cheque.bankAccountId ?? ''
  );
  const [validation, setValidation] = useState('');
  const requestRef = useRef(null);
  const submittingRef = useRef(false);
  const submit = (event) => {
    event.preventDefault();
    if (submittingRef.current || mutation.isPending) return;
    try {
      const signature = JSON.stringify({
        reason: reason.trim(),
        voidDate,
        bankAccountID: bankAccountID ? Number(bankAccountID) : null,
      });
      const key =
        requestRef.current?.signature === signature
          ? requestRef.current.key
          : `VOID-CHQ-${cheque.chequeID ?? cheque.id}-${crypto.randomUUID()}`;
      const payload = buildVoidChequePayload({
        reason,
        voidDate,
        bankAccountID,
        idempotencyKey: key,
      });
      requestRef.current = { signature, key };
      setValidation('');
      submittingRef.current = true;
      mutation.mutate(
        { id: cheque.chequeID ?? cheque.id, ...payload },
        {
          onSuccess: () => {
            setReason('');
            requestRef.current = null;
            onClose();
          },
          onSettled: () => {
            submittingRef.current = false;
          },
        }
      );
    } catch (error) {
      setValidation(error.message);
    }
  };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="void-cheque-title"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="void-cheque-title" className="text-lg font-bold">
            إلغاء الشيك {cheque.chequeNumber}
          </h2>
          <button
            type="button"
            aria-label="إغلاق"
            disabled={mutation.isPending}
            onClick={onClose}
            className="rounded-lg p-2 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label
              htmlFor="void-cheque-reason"
              className="mb-1 block text-sm font-medium"
            >
              سبب الإلغاء <span className="text-red-600">*</span>
            </label>
            <textarea
              id="void-cheque-reason"
              autoFocus
              required
              rows={3}
              value={reason}
              disabled={mutation.isPending}
              onChange={(event) => setReason(event.target.value)}
              className="w-full rounded-lg border border-gray-200 p-3 focus:border-primary focus:outline-none disabled:opacity-50"
            />
          </div>
          <DateInput
            id="void-cheque-date"
            label="تاريخ الإلغاء"
            required
            value={voidDate}
            disabled={mutation.isPending}
            onChange={(event) => setVoidDate(event.target.value)}
          />
          <BankAccountFilter
            label="الحساب البنكي"
            bankId={cheque.bankID ?? cheque.bankId}
            value={bankAccountID}
            selectedLabel={
              cheque.bankAccountNameAr ||
              cheque.bankAccountName ||
              cheque.accountNumber
            }
            disabled={mutation.isPending}
            onChange={(event) => setBankAccountID(event.target.value)}
          />
          {(validation || mutation.error) && (
            <p role="alert" className="text-sm text-red-600">
              {validation ||
                getErrorMessage(mutation.error, 'تعذر إلغاء الشيك')}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={onClose}
              className="rounded-lg border border-gray-200 px-4 py-2 disabled:opacity-50"
            >
              تراجع
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || !reason.trim() || !voidDate}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-medium text-white disabled:opacity-50"
            >
              {mutation.isPending && (
                <RefreshCw size={16} className="animate-spin" />
              )}
              {mutation.isPending ? 'جاري الإلغاء...' : 'تأكيد إلغاء الشيك'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default VoidChequeModal;
