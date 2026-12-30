import { accountingName } from '../accounting-i18n.js';
import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { Amount } from './opening-balance-ui';
import { reconciliationTotals } from './opening-balances.utils';
export const OpeningTable = ({
  columns,
  rows,
  empty = i18n.t('accounting:messages.noLinesYetUploadAFileOrAddA'),
}) => {
  useTranslation('accounting');
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full whitespace-nowrap text-start text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            {columns.map(([label]) => (
              <th key={label} className="p-3 font-semibold">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.lineID ?? index} className="border-t border-gray-100">
              {columns.map(([label, render]) => (
                <td key={label} className="p-3">
                  {render(row, index) ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="p-8 text-center text-sm text-gray-500">{empty}</p>
      )}
    </div>
  );
};
const getCards = () => [
  [i18n.t('accounting:labels.trialBalanceTotalDebit'), 'debit'],
  [i18n.t('accounting:labels.trialBalanceTotalCredit'), 'credit'],
  [i18n.t('accounting:labels.overallDifference'), 'difference'],
  [
    i18n.t('accounting:labels.customerBalanceInTheTrialBalance'),
    'customerBalance',
  ],
  [i18n.t('accounting:labels.totalPoliciesAndCustomers'), 'customerDetails'],
  [i18n.t('accounting:labels.customerDifference'), 'customerDifference'],
  [
    i18n.t('accounting:labels.supplierBalanceInTheTrialBalance'),
    'supplierBalance',
  ],
  [i18n.t('accounting:labels.totalSuppliersAndBatches'), 'supplierDetails'],
  [i18n.t('accounting:labels.supplierDifference'), 'supplierDifference'],
];
export default function OpeningReview({ batch }) {
  const { t } = useTranslation('accounting');
  const totals = reconciliationTotals(batch);
  const differences = batch?.reconciliation?.accountDifferences ?? [];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {getCards().map(([label, key]) => (
          <div
            key={key}
            className={
              'rounded-xl border p-4 ' +
              (key.toLowerCase().includes('difference') &&
              totals[key] != null &&
              Number(totals[key]) !== 0
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-gray-200 bg-white')
            }
          >
            <p className="text-xs text-gray-500">{label}</p>
            <p className="mt-2 text-xl font-bold">
              <Amount value={totals[key]} />
            </p>
          </div>
        ))}
      </div>
      <p className="text-sm text-gray-500">
        {t(
          'accounting:messages.figuresAndReconciliationResultsComeOnlyFromTheServer'
        )}
      </p>
      <h3 className="font-bold">{t('accounting:labels.accountDifferences')}</h3>
      <OpeningTable
        rows={differences}
        empty={t(
          'accounting:messages.theServerHasNotSentReconciliationDetailsYet'
        )}
        columns={[
          [
            t('accounting:labels.account'),
            (r) => accountingName(r, 'accountName') || r.accountCode,
          ],
          [
            t('accounting:labels.trialBalanceAmount'),
            (r) => <Amount value={r.trialBalanceAmount} />,
          ],
          [
            t('accounting:labels.importedDetailedBalance'),
            (r) => <Amount value={r.detailAmount} />,
          ],
          [
            t('accounting:labels.difference'),
            (r) => (
              <span
                className={
                  Number(r.difference) !== 0 ? 'text-red-700 font-bold' : ''
                }
              >
                <Amount value={r.difference} />
              </span>
            ),
          ],
          [
            t('accounting:labels.status'),
            (r) =>
              r.isMatched === true
                ? t('accounting:labels.matched')
                : r.isMatched === false
                  ? t('accounting:labels.unmatched')
                  : t('accounting:labels.awaitingReconciliation'),
          ],
        ]}
      />
    </div>
  );
}
