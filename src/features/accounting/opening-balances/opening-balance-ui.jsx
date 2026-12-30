import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { Link, useOutletContext } from 'react-router-dom';
import { CheckCircle2, FileCheck2, LockKeyhole } from 'lucide-react';
import { formatCurrency } from '../../../shared/utils/report-formatters';
import {
  batchId,
  batchStatus,
  canApproveBatch,
  canValidateBatch,
  getOpeningBalanceAccess,
  sectionLabels,
  serverTotals,
  validationErrors,
} from './opening-balances.utils';
const tones = {
  Draft: 'bg-gray-100 text-gray-700',
  Validated: 'bg-sky-50 text-sky-700',
  Approved: 'bg-emerald-50 text-emerald-700',
  Posted: 'bg-indigo-50 text-indigo-700',
};
export const StatusBadge = ({ batch }) => {
  const { t } = useTranslation('accounting');
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold ${tones[batchStatus(batch)] ?? tones.Draft}`}
    >
      {batchStatus(batch) === 'Posted' && <LockKeyhole size={12} />}
      {{
        Draft: t('accounting:labels.draft'),
        Validated: t('accounting:labels.validated'),
        Approved: t('accounting:labels.approved'),
        Posted: t('accounting:labels.posted'),
      }[batchStatus(batch)] || t('accounting:labels.unspecified2')}
    </span>
  );
};
export const Amount = ({ value }) => {
  useTranslation('accounting');
  return (
    <span dir="ltr" className="inline-block tabular-nums">
      {value == null ? '—' : formatCurrency(value)}
    </span>
  );
};
export const BatchSummary = ({ batch, dirty }) => {
  const { t } = useTranslation('accounting');
  const totals = serverTotals(batch);
  return (
    <div className="grid gap-3 sm:grid-cols-3" aria-live="polite">
      {[
        [t('accounting:labels.totalDebit'), totals.debit, 'text-emerald-700'],
        [t('accounting:labels.totalCredit'), totals.credit, 'text-primary'],
        [
          t('accounting:labels.difference'),
          totals.difference,
          totals.difference != null && Number(totals.difference) !== 0
            ? 'text-red-700 bg-red-50 border-red-200'
            : 'text-gray-900',
        ],
      ].map(([label, value, tone]) => (
        <div
          key={label}
          className={`rounded-xl border border-gray-200 bg-white p-4 ${tone}`}
        >
          <p className="text-xs text-gray-500">{label}</p>
          <p className="mt-2 text-xl font-bold">
            <Amount value={value} />
          </p>
        </div>
      ))}
      {dirty && (
        <p className="text-xs text-amber-700 sm:col-span-3">
          {t('accounting:messages.totalsAppearAfterTheDraftIsSavedAndReviewed')}
        </p>
      )}
    </div>
  );
};
export const ErrorPanel = ({
  value,
  title = i18n.t('accounting:labels.reviewErrors'),
  message,
}) => {
  const { t } = useTranslation('accounting');
  const errors = validationErrors(value);
  if (
    !errors.length &&
    !message &&
    value?.isValid !== false &&
    value?.success !== false
  )
    return null;
  return (
    <section
      role="alert"
      className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800"
    >
      <h2 className="font-bold">{title}</h2>
      {(message || value?.message) && <p>{message || value.message}</p>}
      {!errors.length && !message && !value?.message && (
        <p>
          {t('accounting:messages.theDataDidNotPassValidationReviewTheSession')}
        </p>
      )}
      {errors.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr>
                <th className="p-2">{t('accounting:labels.section')}</th>
                <th className="p-2">{t('accounting:labels.rowNumber')}</th>
                <th className="p-2">{t('accounting:labels.errorReason')}</th>
              </tr>
            </thead>
            <tbody>
              {errors.map((error, index) => (
                <tr key={index} className="border-t border-red-100">
                  <td className="p-2">
                    {sectionLabels[error.section] ??
                      error.sectionName ??
                      error.section ??
                      t('accounting:labels.session')}
                  </td>
                  <td className="p-2">
                    {error.rowNumber ?? error.lineNumber ?? error.row ?? '—'}
                  </td>
                  <td className="p-2">
                    {error.message ??
                      error.errorMessage ??
                      error.reason ??
                      t('accounting:labels.invalidData')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
export const BatchActions = ({
  batch,
  dirty = false,
  busy = false,
  validation,
  onAction,
}) => {
  const { t } = useTranslation('accounting');
  const access = getOpeningBalanceAccess(useOutletContext());
  const status = batchStatus(batch);
  const id = batchId(batch);
  const journalId =
    batch?.journalEntryID ??
    batch?.journalEntryId ??
    batch?.openingBalanceJournalEntryID;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {['Draft', 'Validated'].includes(status) && (
        <button
          type="button"
          disabled={
            !access.canEdit || !id || busy || !canValidateBatch(batch, dirty)
          }
          onClick={() => onAction('validate')}
          className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-white px-3 py-2 text-sm text-primary disabled:opacity-40"
        >
          <FileCheck2 size={15} />
          {t('accounting:labels.validate')}
        </button>
      )}
      {status !== 'Posted' && (
        <button
          type="button"
          disabled={
            !access.canPost ||
            busy ||
            !canApproveBatch(batch, dirty, validation)
          }
          onClick={() => onAction('approve')}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white disabled:opacity-40"
        >
          <CheckCircle2 size={15} />
          {t('accounting:labels.approve')}
        </button>
      )}
      {status !== 'Posted' && (
        <button
          type="button"
          disabled
          title={t(
            'accounting:labels.sessionPostingIsAwaitingTheServerEndpoint'
          )}
          className="rounded-lg bg-primary px-3 py-2 text-sm text-white opacity-40"
        >
          {t('accounting:labels.post')}
        </button>
      )}
      {journalId != null && (
        <Link
          to={`/entries/${journalId}`}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-primary"
        >
          {t('accounting:labels.viewEntry')}{' '}
          {batch.journalEntryNumber ??
            batch.openingBalanceJournalEntryNumber ??
            ''}
        </Link>
      )}
    </div>
  );
};
export const QueryState = ({ query, children }) => {
  const { t } = useTranslation('accounting');
  return query.isPending ? (
    <p role="status" className="p-8 text-center text-gray-500">
      {t('accounting:labels.loadingData')}
    </p>
  ) : query.isError ? (
    <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
      {t('accounting:labels.unableToLoadData')}{' '}
      <button
        type="button"
        className="underline"
        onClick={() => query.refetch()}
      >
        {t('accounting:labels.retry')}
      </button>
    </div>
  ) : (
    children
  );
};
export const InlineTotals = ({ value }) => {
  const { t } = useTranslation('accounting');
  const totals = serverTotals(value);
  return (
    <span className="text-xs font-normal text-gray-500">
      {t('accounting:labels.debit2')}
      <Amount value={totals.debit} /> {t('accounting:labels.credit2')}{' '}
      <Amount value={totals.credit} />
    </span>
  );
};
