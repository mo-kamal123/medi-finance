import { accountingName } from '../accounting-i18n.js';
import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { Upload, Download, Plus } from 'lucide-react';
import { Amount } from './opening-balance-ui';
import { OpeningTable } from './opening-review';
import { lineSection } from './opening-balances.utils';
import { openingImportsApi } from './opening-imports.api';
const btn =
  'inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm disabled:opacity-40';
const needsDetail = (r) =>
  r.requiresDetail === true ||
  r.isCustomerAccount === true ||
  r.isSupplierAccount === true ||
  ['customer', 'customers', 'supplier', 'suppliers'].includes(
    String(r.subledgerType ?? r.accountPurpose ?? '').toLowerCase()
  );
const source = (r) =>
  r.sourceName ??
  {
    TrialBalance: i18n.t('accounting:labels.trialBalance'),
    Manual: i18n.t('accounting:labels.manualEntry'),
    CustomerImport: i18n.t('accounting:labels.importCustomers'),
    SupplierAging: i18n.t('accounting:labels.agingFile'),
  }[r.source] ??
  r.source ??
  i18n.t('accounting:labels.savedLine');
export default function OpeningSessionStage({
  step,
  batch,
  lines,
  canAdd,
  onAdd,
  onRemove,
}) {
  const { t } = useTranslation('accounting');
  const trial =
    batch?.trialBalanceLines ??
    lines.filter((r) => ['general', 'banks', 'cash'].includes(lineSection(r)));
  const customers =
    batch?.customerLines ?? lines.filter((r) => lineSection(r) === 'customers');
  const suppliers =
    batch?.supplierLines ?? lines.filter((r) => lineSection(r) === 'suppliers');
  const upload =
    step === 0
      ? t('accounting:labels.uploadTrialBalanceExcelFile')
      : step === 1
        ? t('accounting:labels.uploadCustomerAndPolicyDetails')
        : t('accounting:labels.uploadAgingAndBatchFile');
  const operation =
    step === 0
      ? 'previewTrialBalance'
      : step === 1
        ? 'previewCustomers'
        : 'previewSuppliers';
  // Import actions remain disabled until real session-scoped transports are supplied.
  const available = openingImportsApi[operation].available;
  const manual = (
    <button
      type="button"
      onClick={() =>
        onAdd(step === 1 ? 'customers' : step === 2 ? 'suppliers' : 'general')
      }
      disabled={!canAdd}
      className={btn}
    >
      <Plus size={16} />
      {t('accounting:labels.addManualLine')}
    </button>
  );
  const removeColumn = onRemove
    ? [
        [
          '',
          (r) =>
            r.localKey ? (
              <button
                type="button"
                className="text-red-700 underline"
                onClick={() => onRemove(r.localKey)}
              >
                {t('accounting:labels.deleteLine')}
              </button>
            ) : null,
        ],
      ]
    : [];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!available}
          title={t('accounting:labels.awaitingTheSessionImportEndpoint')}
          className={btn}
        >
          <Upload size={16} />
          {upload}
        </button>
        {step === 0 && (
          <button
            type="button"
            disabled={!openingImportsApi.downloadTrialBalanceTemplate.available}
            title={t('accounting:labels.awaitingTheServerTemplate')}
            className={btn}
          >
            <Download size={16} />
            {t('accounting:labels.downloadTrialBalanceTemplate')}
          </button>
        )}
        {manual}
      </div>
      {!available && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {t('accounting:labels.uploadFiles')}
          {step === 0 ? t('accounting:labels.andDownloadTheTemplate') : ''}
          {t(
            'accounting:messages.awaitingTheOpeningBalanceSessionEndpointsNoSimulatedImport'
          )}
        </p>
      )}
      {step === 0 && (
        <>
          <p className="text-sm text-gray-500">
            {t(
              'accounting:messages.accountsAppearOnlyAfterImportingOrAddingThemCustomer'
            )}
          </p>
          <OpeningTable
            rows={trial}
            columns={[
              [t('accounting:labels.accountCode'), (r) => r.accountCode],
              [
                t('accounting:labels.accountName'),
                (r) => accountingName(r, 'accountName') || r.label,
              ],
              [t('accounting:labels.level'), (r) => r.level],
              [
                t('accounting:labels.openingDebit'),
                (r) => <Amount value={r.openingDebit} />,
              ],
              [
                t('accounting:labels.openingCredit'),
                (r) => <Amount value={r.openingCredit} />,
              ],
              [
                t('accounting:labels.lineSource'),
                (r) =>
                  batch?.trialBalanceLines?.includes(r)
                    ? t('accounting:labels.trialBalance')
                    : source(r),
              ],
              [
                t('accounting:labels.status'),
                (r) =>
                  needsDetail(r) ? (
                    <span className="rounded bg-amber-50 px-2 py-1 text-amber-800">
                      {t('accounting:labels.detailsRequired')}
                    </span>
                  ) : (
                    (r.statusName ??
                    r.importStatus ??
                    (r.localKey ? t('accounting:labels.unsaved') : '—'))
                  ),
              ],
              ...removeColumn,
            ]}
          />
        </>
      )}
      {step === 1 && (
        <>
          <p className="text-sm text-gray-500">
            {t(
              'accounting:messages.selectThePartyByPolicyNameFromCustomerAccounts'
            )}
          </p>
          <OpeningTable
            rows={customers}
            columns={[
              [
                t('accounting:labels.customer'),
                (r) => accountingName(r, 'customerName'),
              ],
              [
                t('accounting:labels.policyParty'),
                (r) =>
                  accountingName(r, 'policyName') ||
                  accountingName(r, 'accountName'),
              ],
              [
                t('accounting:labels.postingAccount'),
                (r) =>
                  accountingName(r, 'postingAccountName') ||
                  accountingName(r, 'controlAccountName') ||
                  r.accountID,
              ],
              [
                t('accounting:labels.openingDebit'),
                (r) => <Amount value={r.openingDebit} />,
              ],
              [
                t('accounting:labels.openingCredit'),
                (r) => <Amount value={r.openingCredit} />,
              ],
              [
                t('accounting:labels.statusDataSource'),
                (r) =>
                  (r.importStatus ??
                    (r.localKey
                      ? t('accounting:labels.unsaved')
                      : t('accounting:labels.saved2'))) +
                  ' / ' +
                  source(r),
              ],
              ...removeColumn,
            ]}
          />
        </>
      )}
      {step === 2 && (
        <>
          <p className="text-sm text-gray-500">
            {t(
              'accounting:messages.theRemainingBatchAmountsDetailTheSupplierBalanceDo'
            )}
          </p>
          <OpeningTable
            rows={suppliers}
            columns={[
              [
                t('accounting:labels.supplier2'),
                (r) => accountingName(r, 'supplierName'),
              ],
              [
                t('accounting:labels.batchNumber'),
                (r) =>
                  r.batchNumber ??
                  (r.localKey
                    ? t('accounting:labels.directSupplierLine')
                    : null),
              ],
              [
                t('accounting:labels.batchAmount'),
                (r) => <Amount value={r.batchAmount} />,
              ],
              [
                t('accounting:labels.paid'),
                (r) => <Amount value={r.paidAmount} />,
              ],
              [
                t('accounting:labels.remaining'),
                (r) => <Amount value={r.remainingAmount} />,
              ],
              [
                t('accounting:labels.openingCreditBalance'),
                (r) => <Amount value={r.openingCredit} />,
              ],
              [
                t('accounting:labels.openingDebitBalance'),
                (r) => <Amount value={r.openingDebit} />,
              ],
              [
                t('accounting:labels.importStatus'),
                (r) =>
                  r.importStatus ??
                  (r.localKey
                    ? t('accounting:labels.manualEntryUnsaved')
                    : '—'),
              ],
              ...removeColumn,
            ]}
          />
        </>
      )}
    </div>
  );
}
