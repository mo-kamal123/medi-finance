import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LoaderCircle, Undo2 } from 'lucide-react';
import { updateBatchStatus } from '../api/batches.api';
import { invoicesKeys } from '../../../transactions/invoices/shared/hooks/invoices.keys';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
const ReturnBatchButton = ({
  batchNumber,
  status,
  statusID,
  iconOnly = false,
  className = '',
}) => {
  const { t } = useTranslation('masterData');
  const queryClient = useQueryClient();
  const submitting = useRef(false);
  const isReturned =
    Number(statusID) === 7 || String(status ?? '').trim() === 'مرسل للمطالبات';
  const mutation = useMutation({
    mutationFn: updateBatchStatus,
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['batches', 'list'],
        }),
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.batch(String(batchNumber)),
        }),
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.lists(),
        }),
        queryClient.invalidateQueries({
          queryKey: invoicesKeys.details(),
        }),
      ]);
      toast.success(t('labels.batchReturned'));
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, t('labels.batchReturnFailed'))),
  });
  const hasReturned =
    isReturned ||
    (mutation.isSuccess && mutation.variables?.batchNumber === batchNumber);
  const handleReturn = async (event) => {
    event.stopPropagation();
    if (submitting.current || hasReturned) return;
    submitting.current = true;
    try {
      await mutation.mutateAsync({
        batchNumber,
        statusID: 7,
      });
    } catch {
      // The mutation displays the server error through the toast.
    } finally {
      submitting.current = false;
    }
  };
  return (
    <button
      type="button"
      onClick={handleReturn}
      disabled={
        mutation.isPending || hasReturned || !String(batchNumber ?? '').trim()
      }
      title={t(
        hasReturned ? 'labels.returnedToClaims' : 'labels.returnToClaims'
      )}
      aria-label={t('labels.returnBatchToClaims', {
        batchNumber: batchNumber ?? '',
      })}
      className={`inline-flex items-center justify-center gap-2 rounded-lg p-2 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {mutation.isPending ? (
        <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
      ) : (
        <Undo2 size={18} aria-hidden="true" />
      )}
      {!iconOnly &&
        t(mutation.isPending ? 'labels.returning' : 'labels.returnToClaims')}
    </button>
  );
};
export default ReturnBatchButton;
