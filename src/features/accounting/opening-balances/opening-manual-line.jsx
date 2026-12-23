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
  general: 'حساب عام',
  customers: 'عميل وبوليصة',
  suppliers: 'مورد',
  banks: 'حساب بنكي',
  cash: 'خزنة',
};
const input = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2';
export default function OpeningManualLine({
  initialType = 'general',
  form,
  onAdd,
  onClose,
}) {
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
      ? (r.accountNameAr ?? r.accountNameEn ?? 'بوليصة بلا اسم')
      : (r.nameAr ??
          r.accountNameAr ??
          r.supplierNameAr ??
          r.providerNameAr ??
          r.supplierName ??
          r.accountNumber ??
          '—');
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
        throw new Error('اختر السطر من نتائج البحث الحالية');
      if (type === 'suppliers' && (supplier.isPending || supplier.isError))
        throw new Error('تعذر قراءة بيانات المورد');
      const line = {
        ...manualOpeningLine(
          type,
          type === 'suppliers'
            ? { ...record, ...unwrap(supplier.data) }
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
      dir="rtl"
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
            إضافة سطر يدوي
          </h2>
          <button type="button" aria-label="إغلاق" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <label className="block text-sm">
          نوع السطر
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
          بحث بالاسم أو الكود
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
            {getErrorMessage(lookup.error, 'تعذر تحميل النتائج')}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => lookup.refetch()}
            >
              إعادة المحاولة
            </button>
          </p>
        ) : (
          <label className="block text-sm">
            {type === 'customers' ? 'البوليصة / المتعامل' : 'الحساب / المورد'}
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
                {lookup.isFetching ? 'جاري البحث...' : 'اختر'}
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
              السابق
            </button>
            <span>صفحة {page}</span>
            <button
              type="button"
              disabled={rows.length < 50 || lookup.isFetching}
              onClick={() => {
                setPage(page + 1);
                setSelected('');
              }}
            >
              التالي
            </button>
          </div>
        )}
        {type === 'customers' && (
          <p className="text-xs text-gray-500">
            اسم المتعامل هو اسم البوليصة. حساب الترحيل والعميل والبوليصة تؤخذ من
            الخادم؛ لا تحتاج حساب شجرة شخصيًا.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          {['openingDebit', 'openingCredit'].map((field) => (
            <label key={field} className="text-sm">
              {field === 'openingDebit' ? 'مدين افتتاحي' : 'دائن افتتاحي'}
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
          الوصف
          <input
            maxLength={1000}
            className={input}
            value={amounts.descriptionAr}
            onChange={(e) =>
              setAmounts({ ...amounts, descriptionAr: e.target.value })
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
            إلغاء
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
            إضافة السطر
          </button>
        </div>
      </form>
    </div>
  );
}
