import { accountingName } from '../accounting-i18n.js';
import i18n from '../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useDebounce } from '../../../shared/lib/use-debounce';
import { getErrorMessage } from '../../../shared/lib/toast';
import { getCustomerAccounts } from '../../master-data/customers/api/customers.api';
import {
  getSuppliers,
  getSupplier,
} from '../../master-data/suppliers/api/suppliers.api';
import {
  getFinalAccounts,
  getOpeningBankAccounts,
} from './opening-balances.api';
import {
  isGeneralAccount,
  isCashAccount,
  editAmount,
  createBatchPayload,
  unwrap,
} from './opening-balances.utils';
import { manualOpeningLine } from './opening-manual.utils';
const types = {
  get general() {
    return i18n.t('accounting:labels.generalAccount');
  },
  get customers() {
    return i18n.t('accounting:labels.customerAndPolicy');
  },
  get suppliers() {
    return i18n.t('accounting:labels.supplier');
  },
  get banks() {
    return i18n.t('accounting:labels.bankAccount');
  },
  get cash() {
    return i18n.t('accounting:labels.cashAccount');
  },
};
const input = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2';
export default function OpeningManualLine({
  initialType = 'general',
  form,
  onAdd,
  onClose,
}) {
  const { t } = useTranslation('accounting');
  const title = useId();
  const [type, setType] = useState(initialType),
    [search, setSearch] = useState(''),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState('');
  const [amounts, setAmounts] = useState({
      openingDebit: '',
      openingCredit: '',
      descriptionAr: '',
    }),
    [error, setError] = useState('');
  const querySearch = useDebounce(search, 300);
  const lookup = useQuery({
    queryKey: ['opening-balances', 'manual', type, querySearch, page],
    queryFn: async ({ signal }) => {
      if (type === 'customers')
        return (
          await getCustomerAccounts({
            search: querySearch,
            pageNumber: page,
            pageSize: 50,
          })
        ).items;
      if (type === 'suppliers')
        return (
          await getSuppliers({
            search: querySearch,
            pageNumber: page,
            pageSize: 50,
          })
        ).items;
      const rows =
        type === 'banks'
          ? await getOpeningBankAccounts(signal)
          : await getFinalAccounts(signal);
      return rows
        .filter((r) =>
          type === 'general'
            ? isGeneralAccount(r)
            : type === 'cash'
              ? isCashAccount(r) &&
                r.isActive !== false &&
                r.isActivated !== false &&
                r.hasChildren !== true
              : r.isActive !== false
        )
        .filter((r) =>
          (String(r.accountCode ?? '') + ' ' + label(r))
            .toLowerCase()
            .includes(querySearch.toLowerCase())
        );
    },
  });
  const rows = lookup.data ?? [];
  const record = selected === '' ? null : rows[Number(selected)];
  const supplierID = record?.supplierID ?? record?.supplierId ?? record?.id;
  const supplier = useQuery({
    queryKey: ['opening-balances', 'manual-supplier', supplierID],
    queryFn: () => getSupplier(supplierID),
    enabled: type === 'suppliers' && !!supplierID,
  });
  function label(r) {
    return type === 'customers'
      ? accountingName(r, 'accountName') || t('accounting:labels.unnamedPolicy')
      : accountingName(r) ||
          accountingName(r, 'accountName') ||
          accountingName(r, 'supplierName') ||
          accountingName(r, 'providerName') ||
          r.accountNumber ||
          '—';
  }
  function submit(event) {
    event.preventDefault();
    setError('');
    try {
      if (
        !record ||
        lookup.isFetching ||
        lookup.isError ||
        search !== querySearch
      )
        throw new Error(
          t('accounting:messages.selectALineFromTheCurrentSearchResults')
        );
      if (type === 'suppliers' && (supplier.isPending || supplier.isError))
        throw new Error(t('accounting:labels.unableToReadSupplierData'));
      const line = {
        ...manualOpeningLine(
          type,
          type === 'suppliers'
            ? {
                ...record,
                ...unwrap(supplier.data),
              }
            : record
        ),
        ...amounts,
      };
      createBatchPayload(form, [line]);
      onAdd(line);
      onClose();
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      dir={i18n.dir()}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title}
        className="max-h-[90dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id={title} className="text-xl font-bold">
            {t('accounting:labels.addManualLine')}
          </h2>
          <button
            type="button"
            aria-label={t('accounting:labels.close2')}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <label className="block text-sm">
          {t('accounting:labels.lineType')}
          <select
            className={input}
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setSelected('');
              setSearch('');
              setPage(1);
              setError('');
            }}
          >
            {Object.entries(types).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          {t('accounting:labels.searchByNameOrCode')}
          <input
            className={input}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelected('');
              setPage(1);
            }}
          />
        </label>
        {lookup.isError ? (
          <p role="alert" className="text-red-700">
            {getErrorMessage(
              lookup.error,
              t('accounting:labels.unableToLoadResults')
            )}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => lookup.refetch()}
            >
              {t('accounting:labels.retry')}
            </button>
          </p>
        ) : (
          <label className="block text-sm">
            {type === 'customers'
              ? t('accounting:labels.policyParty')
              : t('accounting:labels.accountSupplier')}
            <select
              className={input}
              value={selected}
              disabled={lookup.isFetching || search !== querySearch}
              onChange={(e) => {
                setSelected(e.target.value);
                setError('');
              }}
            >
              <option value="">
                {lookup.isFetching
                  ? t('accounting:labels.searching')
                  : t('accounting:labels.select')}
              </option>
              {rows.map((r, i) => (
                <option key={i} value={i}>
                  {label(r)}
                  {r.accountCode ? ' — ' + r.accountCode : ''}
                </option>
              ))}
            </select>
          </label>
        )}
        {['customers', 'suppliers'].includes(type) && (
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              disabled={page === 1 || lookup.isFetching}
              onClick={() => {
                setPage(page - 1);
                setSelected('');
              }}
            >
              {t('accounting:labels.previous')}
            </button>
            <span>
              {t('accounting:labels.page')} {page}
            </span>
            <button
              type="button"
              disabled={rows.length < 50 || lookup.isFetching}
              onClick={() => {
                setPage(page + 1);
                setSelected('');
              }}
            >
              {t('accounting:labels.next')}
            </button>
          </div>
        )}
        {type === 'customers' && (
          <p className="text-xs text-gray-500">
            {t('accounting:messages.thePartyNameIsThePolicyNameThePosting')}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          {['openingDebit', 'openingCredit'].map((field) => (
            <label key={field} className="text-sm">
              {field === 'openingDebit'
                ? t('accounting:labels.openingDebit')
                : t('accounting:labels.openingCredit')}
              <input
                dir="ltr"
                inputMode="decimal"
                placeholder="0.00"
                className={input}
                value={amounts[field]}
                disabled={
                  Number(
                    amounts[
                      field === 'openingDebit'
                        ? 'openingCredit'
                        : 'openingDebit'
                    ]
                  ) > 0
                }
                onChange={(e) =>
                  setAmounts(editAmount(amounts, field, e.target.value))
                }
                onBlur={() =>
                  setAmounts((prev) => ({
                    ...prev,
                    [field]:
                      prev[field] === '' ? '' : Number(prev[field]).toFixed(2),
                  }))
                }
              />
            </label>
          ))}
        </div>
        <label className="block text-sm">
          {t('accounting:labels.description')}
          <input
            maxLength={1000}
            className={input}
            value={amounts.descriptionAr}
            onChange={(e) =>
              setAmounts({
                ...amounts,
                descriptionAr: e.target.value,
              })
            }
          />
        </label>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2"
          >
            {t('accounting:labels.cancel')}
          </button>
          <button
            type="submit"
            disabled={
              !record ||
              lookup.isFetching ||
              lookup.isError ||
              (type === 'suppliers' && (supplier.isPending || supplier.isError))
            }
            className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-40"
          >
            {t('accounting:labels.addLine')}
          </button>
        </div>
      </form>
    </div>
  );
}
