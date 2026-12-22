import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { getErrorMessage } from '../../../shared/lib/toast';
import { ErrorPanel } from './opening-balance-ui';
import ReportResults from '../../reports/general-accounts/report-results';
import { importBatchAging } from './opening-balances.api';

export const CustomerImport = () => (
  <section className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
    <h3 className="font-semibold">استيراد Excel للعملاء</h3>
    <p className="text-sm text-gray-600">
      المطابقة باستخدام CustomerOldID. رقم PolicyID اختياري للعميل بدون بوليصة،
      وحساب العملاء يحدده الخادم.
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
      رفع الملف ومعاينة الصفوف
    </button>
    <p className="text-xs text-amber-800">
      استيراد العملاء ومعاينة السطور الصحيحة والمرفوضة غير متاحين حاليًا. يمكنك
      إدخال الأرصدة يدويًا أدناه.
    </p>
  </section>
);

export const BatchAgingImport = ({
  periodId,
  disabled,
  hasSupplierDrafts,
  onImported,
  onBusyChange,
}) => {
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
      return client.invalidateQueries({ queryKey: ['opening-balances'] });
    },
  });
  const locked =
    disabled || !periodId || hasSupplierDrafts || mutation.isPending;
  return (
    <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
      <h3 className="font-semibold">استيراد أعمار ذمم الباتشات</h3>
      <p className="text-sm text-gray-600">
        يضيف الاستيراد أرصدة افتتاحية للفترة المختارة مباشرة. لا تُضاف هذه
        الأرصدة مرة ثانية إلى سطور الدفعة أو إلى رصيد المورد المباشر.
      </p>
      <label className="block text-sm">
        ملف أعمار الذمم الحالي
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
      {file && <p className="text-sm">الملف: {file.name}</p>}
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={confirmed}
          disabled={locked || !file}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
        أؤكد استيراد أرصدة الباتشات للفترة المختارة وعدم تكرارها في هذه الدفعة.
      </label>
      <button
        type="button"
        disabled={locked || !file || !confirmed}
        onClick={() => mutation.mutate()}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
      >
        <Upload size={16} />
        {mutation.isPending ? 'جاري الاستيراد...' : 'استيراد للفترة المالية'}
      </button>
      {hasSupplierDrafts && (
        <p className="text-sm text-red-700">
          امسح سطور الموردين المدخلة قبل استيراد الباتشات لتجنب تكرار الأرصدة.
        </p>
      )}
      <ErrorPanel
        value={mutation.error?.response?.data}
        message={
          mutation.error && getErrorMessage(mutation.error, 'تعذر الاستيراد')
        }
      />
      {mutation.isSuccess && (
        <div className="space-y-3 rounded-lg bg-white p-4">
          <h4 className="font-semibold text-emerald-700">
            نتيجة الاستيراد من الخادم
          </h4>
          <ErrorPanel value={mutation.data} />
          {mutation.data != null && <ReportResults value={mutation.data} />}
        </div>
      )}
    </section>
  );
};
