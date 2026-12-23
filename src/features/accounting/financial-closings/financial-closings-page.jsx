import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { FileCheck, RefreshCw } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import SearchableSelect from '../../../shared/ui/searchable-select';
import AdditionalFilters from '../../../shared/ui/additional-filters';
import Table from '../../../shared/ui/table';
import PageLoader from '../../../shared/ui/page-loader';
import { formatDate } from '../../../shared/utils/formatters';
import { getErrorMessage, toast } from '../../../shared/lib/toast';
import { useFinancialPeriods } from '../../transactions/invoices/shared/hooks/invoices.queries';
import ReportResults from '../../reports/general-accounts/report-results';
import ClosureActionForm from './closure-action-form';
import {
  getFinancialClosings,
  closeFinancialPeriod,
  yearEndClosing,
  reopenFinancialClosing,
} from './financial-closings.api';
import {
  canReopenClosure,
  closureId,
  closureIsActive,
  closureRows,
  closureType,
  closureTypeLabel,
  periodId,
  periodLabel,
} from './financial-closings.utils';

const actionLabels = {
  Close: 'تأكيد الإقفال',
  YearEnd: 'تأكيد الإقفال السنوي',
  Reopen: 'تأكيد إعادة الفتح',
};

const FinancialClosingsPage = () => {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    financialPeriodId: /^\d+$/.test(searchParams.get('financialPeriodId') ?? '')
      ? searchParams.get('financialPeriodId')
      : '',
    activeOnly: true,
  }));
  const [operation, setOperation] = useState('List');
  const [target, setTarget] = useState(null);
  const [review, setReview] = useState(null);
  const [result, setResult] = useState(null);
  const [formVersion, setFormVersion] = useState(0);
  const submitting = useRef(false);
  const actionFormRef = useRef(null);
  useEffect(() => {
    if (operation === 'Reopen' && target && !review)
      actionFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
  }, [operation, target, review]);
  const queryClient = useQueryClient();
  const periodsQuery = useFinancialPeriods();
  const periods = periodsQuery.data ?? [];
  const list = useQuery({
    queryKey: ['financial-closings', filters],
    queryFn: ({ signal }) => getFinancialClosings(filters, signal),
  });
  const rows = closureRows(list.data);
  const mutation = useMutation({
    retry: false,
    mutationFn: (action) =>
      action.operation === 'Close'
        ? closeFinancialPeriod(action.payload)
        : action.operation === 'YearEnd'
          ? yearEndClosing(action.payload)
          : reopenFinancialClosing({ id: action.id, ...action.payload }),
    onSuccess: async (data, action) => {
      setResult({ data, operation: action.operation });
      setReview(null);
      setTarget(null);
      setFormVersion((previous) => previous + 1);
      const keys = [
        ['financial-closings'],
        ['invoices'],
        ['journalEntries'],
        ['journalEntry'],
        ['general-account-report'],
        ['general-ledger'],
        ['trial-balance'],
        ['opening-balances'],
        ['balance-sheet'],
        ['income-statement'],
        ['dashboard'],
      ];
      await Promise.all(
        keys.map((queryKey) => queryClient.invalidateQueries({ queryKey }))
      );
      toast.success(
        action.operation === 'Reopen'
          ? 'تمت إعادة فتح الإقفال بنجاح'
          : 'تم تنفيذ الإقفال بنجاح'
      );
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, 'تعذر تنفيذ العملية')),
    onSettled: () => {
      submitting.current = false;
    },
  });
  const busy = mutation.isPending;
  const switchOperation = (value) => {
    setOperation(value);
    setReview(null);
    mutation.reset();
    if (value !== 'Reopen') setTarget(null);
  };
  const confirm = () => {
    if (!review || busy || submitting.current) return;
    submitting.current = true;
    mutation.mutate(review);
  };
  const columns = [
    { header: 'رقم الإقفال', key: 'id', type: 'custom', render: closureId },
    {
      header: 'الفترة المالية',
      key: 'financialPeriodID',
      type: 'custom',
      render: (row) =>
        row.financialPeriodNameAr ||
        row.periodNameAr ||
        periodLabel(
          periods.find(
            (period) =>
              Number(periodId(period)) ===
              Number(row.financialPeriodID ?? row.financialPeriodId)
          )
        ) ||
        row.financialPeriodID ||
        row.financialPeriodId ||
        '-',
    },
    {
      header: 'نوع الإقفال',
      key: 'closureType',
      type: 'custom',
      render: closureTypeLabel,
    },
    {
      header: 'من تاريخ',
      key: 'fromDate',
      type: 'custom',
      render: (row) => formatDate(row.fromDate),
    },
    {
      header: 'إلى تاريخ',
      key: 'toDate',
      type: 'custom',
      render: (row) => formatDate(row.toDate),
    },
    { header: 'السبب', key: 'reason' },
    {
      header: 'الحالة',
      key: 'isActive',
      type: 'custom',
      render: (row) =>
        closureIsActive(row, filters.activeOnly)
          ? 'ساري'
          : row.reopenedAt || row.isReopened
            ? 'أعيد فتحه'
            : 'غير ساري',
    },
    {
      header: 'التفاصيل والسجل',
      key: 'details',
      type: 'custom',
      render: (row) => (
        <details className="min-w-48 text-start">
          <summary className="cursor-pointer text-primary">
            عرض التفاصيل
          </summary>
          <div className="mt-3">
            <ReportResults value={row} />
          </div>
        </details>
      ),
    },
    {
      header: 'الإجراء',
      key: 'actions',
      type: 'custom',
      render: (row) =>
        canReopenClosure(row, filters.activeOnly) ? (
          <button
            type="button"
            disabled={busy}
            className="whitespace-nowrap rounded-lg border border-primary/30 px-3 py-2 text-primary disabled:opacity-50"
            onClick={() => {
              mutation.reset();
              setReview(null);
              setTarget(row);
              setOperation('Reopen');
            }}
          >
            إعادة الفتح
          </button>
        ) : closureType(row) === 'YearEnd' ? (
          <span className="text-xs text-gray-500">
            الإقفال السنوي لا يُعاد فتحه هنا
          </span>
        ) : (
          '—'
        ),
    },
  ];
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[{ label: 'المحاسبة' }, { label: 'الإقفالات المالية' }]}
      />
      <header className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-6">
        <FileCheck size={24} className="text-primary" />
        <h1 className="text-2xl font-bold">الإقفالات المالية</h1>
        <div className="ms-auto w-full sm:w-72">
          <SearchableSelect
            label="نوع العملية"
            disabled={busy}
            value={operation}
            options={[
              { value: 'List', label: 'عرض الإقفالات' },
              { value: 'Close', label: 'إقفال شهري أو فترة' },
              { value: 'YearEnd', label: 'إقفال سنوي' },
              { value: 'Reopen', label: 'إعادة فتح إقفال' },
            ]}
            onChange={(event) => switchOperation(event.target.value)}
          />
        </div>
      </header>
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:max-w-md">
            <SearchableSelect
              label="الفترة المالية"
              disabled={busy || periodsQuery.isPending}
              placeholder="كل الفترات"
              value={filters.financialPeriodId}
              options={periods.map((period) => ({
                value: String(periodId(period)),
                label: periodLabel(period),
              }))}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  financialPeriodId: event.target.value,
                }))
              }
            />
          </div>
          <button
            type="button"
            disabled={busy || list.isFetching}
            onClick={() => list.refetch()}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={list.isFetching ? 'animate-spin' : ''}
            />
            تحديث السجل
          </button>
        </div>
        <AdditionalFilters>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.activeOnly}
              disabled={busy}
              onChange={(event) =>
                setFilters((previous) => ({
                  ...previous,
                  activeOnly: event.target.checked,
                }))
              }
            />
            الإقفالات السارية فقط
          </label>
        </AdditionalFilters>
      </section>
      {periodsQuery.isError && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          تعذر تحميل الفترات المالية.{' '}
          <button
            type="button"
            className="underline"
            onClick={() => periodsQuery.refetch()}
          >
            إعادة المحاولة
          </button>
        </div>
      )}
      <div ref={actionFormRef} hidden={Boolean(review)}>
        {operation !== 'List' &&
          !periodsQuery.isPending &&
          !periodsQuery.isError && (
            <ClosureActionForm
              key={`${operation}:${closureId(target) ?? ''}:${formVersion}`}
              operation={operation}
              periods={periods}
              initialPeriodId={filters.financialPeriodId}
              closure={target}
              activeOnly={filters.activeOnly}
              busy={busy}
              onReview={(action) => {
                mutation.reset();
                setResult(null);
                setReview(action);
              }}
            />
          )}
      </div>
      {review && (
        <section
          className="space-y-4 rounded-xl border border-amber-300 bg-amber-50 p-5"
          aria-labelledby="closing-review-title"
        >
          <h2 id="closing-review-title" className="text-lg font-bold">
            مراجعة العملية قبل التنفيذ
          </h2>
          <p className="text-sm">
            {review.operation === 'YearEnd'
              ? 'سيتم إنشاء وترحيل قيود الإقفال والرصيد الافتتاحي وإقفال الفترة بالكامل. هذا الإقفال لا يمكن إعادة فتحه من عملية إعادة الفتح العادية.'
              : review.operation === 'Close'
                ? 'سيتم قفل المدة المحددة دون إنشاء قيد إقفال. يتحقق الخادم من عدم وجود قيود مسودة داخلها.'
                : 'سيتم إعادة فتح الإقفال المحدد بناءً على السبب التالي.'}
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {review.operation !== 'Reopen' && (
              <>
                <div>
                  <dt className="text-gray-600">الفترة الحالية</dt>
                  <dd className="font-semibold">
                    {review.currentPeriodName ||
                      review.payload.financialPeriodID}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-600">الفترة الجديدة</dt>
                  <dd className="font-semibold">
                    {review.nextPeriodName ||
                      review.payload.nextFinancialPeriodID}
                  </dd>
                </div>
              </>
            )}
            {review.operation === 'Close' && (
              <>
                <div>
                  <dt className="text-gray-600">نوع الإقفال</dt>
                  <dd>
                    {review.payload.closureType === 'Monthly' ? 'شهري' : 'فترة'}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-600">من تاريخ</dt>
                  <dd>{formatDate(review.payload.fromDate)}</dd>
                </div>
                <div>
                  <dt className="text-gray-600">إلى تاريخ</dt>
                  <dd>{formatDate(review.payload.toDate)}</dd>
                </div>
              </>
            )}
            {review.operation === 'YearEnd' && (
              <>
                <div>
                  <dt className="text-gray-600">حساب الأرباح المحتجزة</dt>
                  <dd>{review.payload.retainedEarningsAccountID}</dd>
                </div>
              </>
            )}
            {review.operation === 'Reopen' && (
              <div>
                <dt className="text-gray-600">رقم الإقفال</dt>
                <dd>{review.id}</dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-gray-600">السبب</dt>
              <dd className="whitespace-pre-wrap font-semibold">
                {review.payload.reason}
              </dd>
            </div>
          </dl>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={confirm}
              className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {busy && <RefreshCw size={16} className="animate-spin" />}
              {busy ? 'جاري التنفيذ...' : actionLabels[review.operation]}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setReview(null);
                mutation.reset();
              }}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 disabled:opacity-50"
            >
              الرجوع للتعديل
            </button>
          </div>
        </section>
      )}
      {mutation.error && (
        <section
          role="alert"
          className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          <p>{getErrorMessage(mutation.error, 'تعذر تنفيذ العملية')}</p>
          {mutation.error.response?.data &&
            typeof mutation.error.response.data === 'object' && (
              <ReportResults value={mutation.error.response.data} />
            )}
        </section>
      )}
      {result && (
        <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="text-lg font-bold text-emerald-800">
            {result.operation === 'YearEnd'
              ? 'نتيجة الإقفال السنوي والقيود المنشأة'
              : result.operation === 'Reopen'
                ? 'نتيجة إعادة الفتح'
                : 'نتيجة الإقفال'}
          </h2>
          {result.data != null && <ReportResults value={result.data} />}
        </section>
      )}
      <section className="space-y-4">
        <h2 className="text-lg font-bold">سجل الإقفالات وإعادة الفتح</h2>
        {list.isPending ? (
          <PageLoader label="جاري تحميل الإقفالات..." />
        ) : list.error ? (
          <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
            {getErrorMessage(list.error, 'تعذر تحميل السجل')}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => list.refetch()}
            >
              إعادة المحاولة
            </button>
          </div>
        ) : (
          <Table
            columns={columns}
            data={rows}
            loading={list.isFetching}
            emptyMessage="لا توجد إقفالات مطابقة للفلاتر"
          />
        )}
      </section>
    </div>
  );
};

export default FinancialClosingsPage;
