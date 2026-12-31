import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createBankReconciliation,
  finalizeReconciliation,
  ignoreReconciliationItem,
  matchReconciliationItem,
  reconcileLegacy,
  unmatchReconciliationItem,
} from '../api/bank-reconciliations.api';
import { bankReconciliationsKeys } from './bank-reconciliations.keys';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
const invalidateReconciliation = (queryClient, reconciliationId) => {
  queryClient.invalidateQueries({
    queryKey: bankReconciliationsKeys.all,
  });
  if (reconciliationId) {
    queryClient.invalidateQueries({
      queryKey: bankReconciliationsKeys.detail(reconciliationId),
    });
    queryClient.invalidateQueries({
      queryKey: bankReconciliationsKeys.items(reconciliationId),
    });
  }
};
export const useCreateBankReconciliation = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBankReconciliation,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bankReconciliationsKeys.all,
      });
      toast.success(bankT('labels.reconciliationCreatedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToCreateTheReconciliation'))
      );
    },
  });
};
export const useMatchReconciliationItem = (reconciliationId) => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    // payload: { itemId, bankTransactionIDs: number[] } — full new selection.
    // Callers must refetch detail + items afterwards: match returns the
    // single updated item only, not the full new list/balances.
    mutationFn: (payload) =>
      matchReconciliationItem({
        reconciliationId,
        ...payload,
      }),
    onSuccess: () => {
      invalidateReconciliation(queryClient, reconciliationId);
      toast.success(bankT('labels.matchedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToMatchTransactions'))
      );
    },
  });
};
export const useUnmatchReconciliationItem = (reconciliationId) => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId) =>
      unmatchReconciliationItem({
        reconciliationId,
        itemId,
      }),
    onSuccess: () => {
      invalidateReconciliation(queryClient, reconciliationId);
      toast.success(bankT('labels.unmatchedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToUnmatchTransactions'))
      );
    },
  });
};
export const useIgnoreReconciliationItem = (reconciliationId) => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, notes }) =>
      ignoreReconciliationItem({
        reconciliationId,
        itemId,
        notes,
      }),
    onSuccess: () => {
      invalidateReconciliation(queryClient, reconciliationId);
      toast.success(bankT('labels.itemIgnoredSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(error, bankT('labels.unableToIgnoreTheItem'))
      );
    },
  });
};
export const useFinalizeReconciliation = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => finalizeReconciliation(id),
    onSuccess: (_, id) => {
      invalidateReconciliation(queryClient, id);
      toast.success(bankT('labels.reconciliationApprovedSuccessfully'));
    },
    onError: (error) => {
      // Show API message as-is (Arabic supported via detail)
      toast.error(
        getErrorMessage(error, bankT('labels.unableToApproveTheReconciliation'))
      );
    },
  });
};
export const useReconcileLegacy = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => reconcileLegacy(id),
    onSuccess: (_, id) => {
      invalidateReconciliation(queryClient, id);
      toast.success(bankT('labels.reconciliationCompletedSuccessfully'));
    },
    onError: (error) => {
      toast.error(
        getErrorMessage(
          error,
          bankT('labels.unableToCompleteTheReconciliation')
        )
      );
    },
  });
};
