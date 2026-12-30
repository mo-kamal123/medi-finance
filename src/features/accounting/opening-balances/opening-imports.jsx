import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { getErrorMessage } from '../../../shared/lib/toast';
import { ErrorPanel } from './opening-balance-ui';
import ReportResults from '../../reports/general-accounts/report-results';
import { importBatchAging } from './opening-balances.api';
export const CustomerImport = () => {
  const { t } = useTranslation('accounting');
  return (
    <section className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <h3 className="font-semibold">
        {t('accounting:labels.importCustomersFromExcel')}
      </h3>
      <p className="text-sm text-gray-600">
        {t(
          'accounting:messages.matchesUsingCustomeroldidPolicyidIsOptionalForCustomersWithout'
        )}
      </p>
      <div
        dir="ltr"
        className="overflow-x-auto rounded-lg border border-gray-200 bg-white p-3 font-mono text-xs"
      >
        CustomerOldID | CustomerName | PolicyID | OpeningDebit | OpeningCredit |
        Description
      </div>
      <button
        type="button"
        disabled
        className="rounded-lg border border-gray-200 px-4 py-2 text-sm opacity-50"
      >
        {t('accounting:labels.uploadFileAndPreviewRows')}
      </button>
      <p className="text-xs text-amber-800">
        {t(
          'accounting:messages.customerImportAndPreviewsOfAcceptedAndRejectedLines'
        )}
      </p>
    </section>
  );
};
export const BatchAgingImport = ({
  periodId,
  disabled,
  hasSupplierDrafts,
  onImported,
  onBusyChange,
}) => {
  const { t } = useTranslation('accounting');
  const [file, setFile] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => importBatchAging(file, periodId),
    retry: false,
    onMutate: () => onBusyChange(true),
    onSettled: () => onBusyChange(false),
    onSuccess: () => {
      onImported();
      setFile(null);
      setConfirmed(false);
      return client.invalidateQueries({
        queryKey: ['opening-balances'],
      });
    },
  });
  const locked =
    disabled || !periodId || hasSupplierDrafts || mutation.isPending;
  return (
    <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
      <h3 className="font-semibold">
        {t('accounting:labels.importBatchAgingBalances')}
      </h3>
      <p className="text-sm text-gray-600">
        {t(
          'accounting:messages.theImportAddsOpeningBalancesDirectlyToTheSelected'
        )}
      </p>
      <label className="block text-sm">
        {t('accounting:labels.currentAgingFile')}
        <input
          key={mutation.isSuccess ? 'complete' : 'file'}
          type="file"
          accept=".xlsx,.xls,.csv"
          disabled={locked}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setConfirmed(false);
            mutation.reset();
          }}
          className="mt-2 block w-full rounded-lg border border-gray-200 bg-white p-2"
        />
      </label>
      {file && (
        <p className="text-sm">
          {t('accounting:labels.file')} {file.name}
        </p>
      )}
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={confirmed}
          disabled={locked || !file}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
        {t('accounting:messages.iConfirmThatBatchBalancesWillBeImportedFor')}
      </label>
      <button
        type="button"
        disabled={locked || !file || !confirmed}
        onClick={() => mutation.mutate()}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
      >
        <Upload size={16} />
        {mutation.isPending
          ? t('accounting:labels.importing')
          : t('accounting:labels.importForFinancialPeriod')}
      </button>
      {hasSupplierDrafts && (
        <p className="text-sm text-red-700">
          {t(
            'accounting:messages.clearEnteredSupplierLinesBeforeImportingBatchesToAvoid'
          )}
        </p>
      )}
      <ErrorPanel
        value={mutation.error?.response?.data}
        message={
          mutation.error &&
          getErrorMessage(mutation.error, t('accounting:labels.unableToImport'))
        }
      />
      {mutation.isSuccess && (
        <div className="space-y-3 rounded-lg bg-white p-4">
          <h4 className="font-semibold text-emerald-700">
            {t('accounting:labels.importResultsFromTheServer')}
          </h4>
          <ErrorPanel value={mutation.data} />
          {mutation.data != null && <ReportResults value={mutation.data} />}
        </div>
      )}
    </section>
  );
};
