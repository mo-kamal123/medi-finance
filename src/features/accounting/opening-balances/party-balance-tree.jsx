import { accountingName } from '../accounting-i18n.js';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { getCustomers } from '../../master-data/customers/api/customers.api';
import {
  getSuppliers,
  getSupplier,
} from '../../master-data/suppliers/api/suppliers.api';
import { getCustomerOpeningAccounts } from './opening-balances.api';
import {
  lineKey,
  rowsOf,
  serverTotals,
  unwrap,
} from './opening-balances.utils';
import { Amount, QueryState } from './opening-balance-ui';
import { BalanceCells } from './balance-grid';
const PartyChildren = ({ party, kind, drafts, onChange, disabled }) => {
  const { t } = useTranslation('accounting');
  const customer = kind === 'customers';
  const id = customer
    ? (party.customerID ?? party.customerId ?? party.id)
    : (party.supplierID ?? party.supplierId ?? party.id);
  const query = useQuery({
    queryKey: ['opening-balances', 'party', kind, id],
    queryFn: ({ signal }) =>
      customer ? getCustomerOpeningAccounts(id, signal) : getSupplier(id),
    enabled: id != null,
    staleTime: 60_000,
  });
  const detail = unwrap(query.data) ?? {};
  const supplier = {
    ...party,
    ...detail.basicInfo,
    ...detail.financeInfo,
    ...detail,
  };
  const batches = detail.batches ?? [];
  const hasBatches =
    supplier.hasBatches === true ||
    Number(supplier.batchCount) > 0 ||
    batches.length > 0;
  const knownNoBatches =
    supplier.hasBatches === false ||
    supplier.batchCount === 0 ||
    (Array.isArray(detail.batches) && !detail.batches.length);
  const lines = customer
    ? rowsOf(query.data).map((account) => ({
        ...account,
        openingDebit: '',
        openingCredit: '',
        descriptionAr: '',
        accountID: account.accountID ?? account.accountId ?? party.accountID,
        customerID: id,
        customerPolicyID:
          account.customerPolicyID ?? account.customerPolicyId ?? null,
        label:
          accountingName(account, 'policyName') ||
          account.policyDisplayName ||
          (account.customerPolicyID != null
            ? t('accounting:messages.policy', {
                v0: account.policyID ?? account.customerPolicyID,
              })
            : t('accounting:labels.customerBalanceWithoutAPolicy')),
      }))
    : [
        {
          accountID: supplier.accountID ?? supplier.accountId,
          supplierID: id,
          label: t('accounting:labels.supplierBalanceWithoutABatch'),
          hasBatches,
        },
      ];
  return (
    <QueryState query={query}>
      <div className="space-y-3 border-t border-gray-100 bg-gray-50/50 p-4">
        {!customer && (
          <p className="text-xs text-gray-600">
            {t(
              'accounting:messages.batchBalancesAreImportedFromTheAgingFileDirect'
            )}
          </p>
        )}
        {!customer && !knownNoBatches && !hasBatches && (
          <p className="text-sm text-amber-800">
            {t(
              'accounting:messages.theServerHasNotConfirmedThatTheSupplierHas'
            )}
          </p>
        )}
        {lines.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="text-gray-500">
                <tr>
                  <th className="p-2">
                    {customer
                      ? t('accounting:labels.policy')
                      : t('accounting:labels.supplier2')}
                  </th>
                  <th className="p-2">{t('accounting:labels.openingDebit')}</th>
                  <th className="p-2">
                    {t('accounting:labels.openingCredit')}
                  </th>
                  <th className="p-2">{t('accounting:labels.description')}</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={lineKey(line)} className="border-t border-gray-100">
                    <td className="p-2">
                      {line.label}
                      {!line.accountID && (
                        <p className="mt-1 text-xs text-amber-800">
                          {t(
                            'accounting:messages.theServerDidNotIdentifyTheAccountLinkedTo'
                          )}
                        </p>
                      )}
                    </td>
                    <BalanceCells
                      line={{
                        ...line,
                        ...drafts[lineKey(line)],
                      }}
                      disabled={
                        disabled ||
                        !line.accountID ||
                        (!customer && (!knownNoBatches || hasBatches))
                      }
                      onChange={onChange}
                    />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {customer && !lines.length && (
          <p className="text-sm text-gray-500">
            {t(
              'accounting:messages.noPolicyAccountsOrBalanceWithoutAPolicyAre'
            )}
          </p>
        )}
        {!customer && batches.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr>
                  <th className="p-2">{t('accounting:labels.batch')}</th>
                  <th className="p-2">
                    {t('accounting:labels.remainingAmountFromServer')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {batches.map((batch, index) => (
                  <tr key={batch.batchID ?? batch.batchNumber ?? index}>
                    <td className="p-2">{batch.batchNumber}</td>
                    <td className="p-2">
                      <Amount
                        value={batch.remainingAmount ?? batch.outstandingAmount}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </QueryState>
  );
};
const PartyTree = ({ kind, drafts, onChange, disabled }) => {
  const { t } = useTranslation('accounting');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState({});
  const [groupsOpen, setGroupsOpen] = useState({});
  const query = useQuery({
    queryKey: ['opening-balances', 'parties', kind, search, page],
    queryFn: () =>
      (kind === 'customers' ? getCustomers : getSuppliers)({
        search,
        pageNumber: page,
        pageSize: 20,
      }),
  });
  const groups = new Map();
  for (const party of query.data?.items ?? []) {
    const label =
      accountingName(party, 'controlAccountName') ||
      accountingName(party, 'accountName') ||
      (kind === 'customers'
        ? t('accounting:labels.customerAccountDeterminedByServer')
        : t('accounting:messages.supplierCategoryAccount', {
            v0:
              party.providerClass ?? t('accounting:labels.determinedByServer'),
          }));
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(party);
  }
  return (
    <div className="space-y-4">
      <input
        aria-label={t('accounting:labels.searchCustomersOrSuppliers')}
        placeholder={t('accounting:labels.searchByNameOrCode')}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(1);
        }}
        className="w-full max-w-md rounded-lg border border-gray-200 px-3 py-2"
      />
      <QueryState query={query}>
        {[...groups].map(([group, parties]) => (
          <section
            key={group}
            className="overflow-hidden rounded-xl border border-gray-200"
          >
            <button
              type="button"
              aria-expanded={groupsOpen[group] !== false}
              onClick={() =>
                setGroupsOpen((previous) => ({
                  ...previous,
                  [group]: previous[group] === false,
                }))
              }
              className="flex w-full items-center gap-2 bg-primary/5 p-4 text-start font-bold"
            >
              {groupsOpen[group] !== false ? (
                <ChevronDown size={16} />
              ) : (
                <ChevronLeft size={16} />
              )}
              {group}
            </button>
            {groupsOpen[group] !== false &&
              parties.map((party) => {
                const id =
                  kind === 'customers'
                    ? (party.customerID ?? party.customerId ?? party.id)
                    : (party.supplierID ?? party.supplierId ?? party.id);
                const key = `${kind}:${id}`;
                // Catalog totals have no financial-period scope. Only saved batch
                // responses may supply authoritative opening totals.
                const totals = serverTotals();
                return (
                  <div key={key} className="border-t border-gray-100">
                    <button
                      type="button"
                      aria-expanded={Boolean(expanded[key])}
                      onClick={() =>
                        setExpanded((previous) => ({
                          ...previous,
                          [key]: !previous[key],
                        }))
                      }
                      className="flex w-full flex-wrap items-center gap-3 bg-white px-6 py-4 text-start text-sm"
                    >
                      {expanded[key] ? (
                        <ChevronDown size={15} />
                      ) : (
                        <ChevronLeft size={15} />
                      )}
                      <span className="font-semibold">
                        {accountingName(party, 'clientName') ||
                          accountingName(party, 'customerName') ||
                          accountingName(party, 'supplierName') ||
                          accountingName(party) ||
                          id}
                      </span>
                      <span className="text-xs text-gray-500">
                        {party.customerOldID ??
                          party.oldID ??
                          party.supplierCode}
                      </span>
                      <span className="ms-auto text-xs text-gray-500">
                        {t('accounting:labels.debit2')}
                        <Amount value={totals.debit} />{' '}
                        {t('accounting:labels.credit2')}{' '}
                        <Amount value={totals.credit} />
                      </span>
                    </button>
                    {expanded[key] && (
                      <PartyChildren
                        party={party}
                        kind={kind}
                        drafts={drafts}
                        onChange={onChange}
                        disabled={disabled}
                      />
                    )}
                  </div>
                );
              })}
          </section>
        ))}
        {!groups.size && (
          <p className="p-8 text-center text-gray-500">
            {t('accounting:labels.noMatchingResults')}
          </p>
        )}
        {(query.data?.totalPages ?? 1) > 1 && (
          <div className="flex items-center gap-3 text-sm">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              {t('accounting:labels.previous')}
            </button>
            <span>
              {t('accounting:labels.page')}
              {page} {t('accounting:labels.of')} {query.data.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= query.data.totalPages}
              onClick={() => setPage(page + 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              {t('accounting:labels.next')}
            </button>
          </div>
        )}
      </QueryState>
    </div>
  );
};
export default PartyTree;
