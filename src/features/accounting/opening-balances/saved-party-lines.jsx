import { useState } from 'react';
import Table from '../../../shared/ui/table';
import { Amount, InlineTotals } from './opening-balance-ui';

const SavedPartyLines = ({ lines, section, batch }) => {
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
            {lines.find((line) => line.accountID === account)?.accountNameAr ??
              `حساب ${account}`}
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
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-right"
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
                      ? (entries[0].customerNameAr ??
                        entries[0].customerName ??
                        `عميل ${party}`)
                      : (entries[0].supplierNameAr ??
                        entries[0].supplierName ??
                        `مورد ${party}`)}
                  </span>
                  <span className="text-xs text-gray-500">
                    مدين:{' '}
                    <Amount
                      value={summary?.totalDebit ?? summary?.totalOpeningDebit}
                    />{' '}
                    · دائن:{' '}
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
                          header: customer ? 'البوليصة' : 'الباتش / رصيد مباشر',
                          key: 'detail',
                          type: 'custom',
                          render: (line) =>
                            customer
                              ? (line.policyNameAr ??
                                line.policyID ??
                                line.customerPolicyID ??
                                'بدون بوليصة')
                              : (line.batchNumber ?? 'رصيد مورد مباشر'),
                        },
                        {
                          header: 'مدين افتتاحي',
                          key: 'openingDebit',
                          type: 'custom',
                          render: (line) => (
                            <Amount value={line.openingDebit} />
                          ),
                        },
                        {
                          header: 'دائن افتتاحي',
                          key: 'openingCredit',
                          type: 'custom',
                          render: (line) => (
                            <Amount value={line.openingCredit} />
                          ),
                        },
                        { header: 'الوصف', key: 'descriptionAr' },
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
          لا توجد أرصدة في هذا القسم
        </p>
      )}
    </div>
  );
};
export default SavedPartyLines;
