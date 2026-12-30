import { accountingName } from '../accounting-i18n.js';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import Table from '../../../shared/ui/table';
import { Amount, InlineTotals } from './opening-balance-ui';
const SavedPartyLines = ({ lines, section, batch }) => {
  const { t } = useTranslation('accounting');
  const [expanded, setExpanded] = useState({});
  const customer = section === 'customers';
  const groups = new Map();
  for (const line of lines) {
    if (!groups.has(line.accountID)) groups.set(line.accountID, new Map());
    const party = customer ? line.customerID : line.supplierID;
    const parties = groups.get(line.accountID);
    if (!parties.has(party)) parties.set(party, []);
    parties.get(party).push(line);
  }
  return (
    <div className="space-y-3">
      {[...groups].map(([account, parties]) => (
        <section
          key={account}
          className="overflow-hidden rounded-xl border border-gray-200"
        >
          <h3 className="flex flex-wrap items-center justify-between gap-3 bg-primary/5 p-4 font-semibold">
            {accountingName(
              lines.find((line) => line.accountID === account),
              'accountName'
            ) ||
              t('accounting:messages.account', {
                v0: account,
              })}
            <InlineTotals
              value={batch.accountTotals?.find(
                (item) => String(item.accountID) === String(account)
              )}
            />
          </h3>
          {[...parties].map(([party, entries]) => {
            const key = `${account}:${party}`;
            const summary = (
              customer ? batch.customerTotals : batch.supplierTotals
            )?.find(
              (item) =>
                String(item.accountID) === String(account) &&
                String(customer ? item.customerID : item.supplierID) ===
                  String(party)
            );
            return (
              <div key={key} className="border-t border-gray-100">
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-start"
                  aria-expanded={Boolean(expanded[key])}
                  onClick={() =>
                    setExpanded((previous) => ({
                      ...previous,
                      [key]: !previous[key],
                    }))
                  }
                >
                  <span>
                    {expanded[key] ? '−' : '+'}{' '}
                    {customer
                      ? accountingName(entries[0], 'customerName') ||
                        t('accounting:messages.customer', {
                          v0: party,
                        })
                      : accountingName(entries[0], 'supplierName') ||
                        t('accounting:messages.supplier', {
                          v0: party,
                        })}
                  </span>
                  <span className="text-xs text-gray-500">
                    {t('accounting:labels.debit2')}{' '}
                    <Amount
                      value={summary?.totalDebit ?? summary?.totalOpeningDebit}
                    />{' '}
                    {t('accounting:labels.credit2')}{' '}
                    <Amount
                      value={
                        summary?.totalCredit ?? summary?.totalOpeningCredit
                      }
                    />
                  </span>
                </button>
                {expanded[key] && (
                  <div className="overflow-x-auto">
                    <Table
                      showColumnPicker={false}
                      columns={[
                        {
                          header: customer
                            ? t('accounting:labels.policy')
                            : t('accounting:labels.batchDirectBalance'),
                          key: 'detail',
                          type: 'custom',
                          render: (line) =>
                            customer
                              ? accountingName(line, 'policyName') ||
                                line.policyID ||
                                line.customerPolicyID ||
                                t('accounting:labels.withoutAPolicy')
                              : (line.batchNumber ??
                                t('accounting:labels.directSupplierBalance')),
                        },
                        {
                          header: t('accounting:labels.openingDebit'),
                          key: 'openingDebit',
                          type: 'custom',
                          render: (line) => (
                            <Amount value={line.openingDebit} />
                          ),
                        },
                        {
                          header: t('accounting:labels.openingCredit'),
                          key: 'openingCredit',
                          type: 'custom',
                          render: (line) => (
                            <Amount value={line.openingCredit} />
                          ),
                        },
                        {
                          header: t('accounting:labels.description'),
                          key: 'descriptionAr',
                        },
                      ]}
                      data={entries}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ))}
      {!lines.length && (
        <p className="p-8 text-center text-gray-500">
          {t('accounting:labels.noBalancesInThisSection')}
        </p>
      )}
    </div>
  );
};
export default SavedPartyLines;
