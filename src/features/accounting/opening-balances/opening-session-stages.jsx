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
    TrialBalance: 'ميزان المراجعة',
    Manual: 'إضافة يدوية',
    CustomerImport: 'استيراد العملاء',
    SupplierAging: 'ملف أعمار الذمم',
  }[r.source] ??
  r.source ??
  'سطر محفوظ';
export default function OpeningSessionStage({
  step,
  batch,
  lines,
  canAdd,
  onAdd,
  onRemove,
}) {
  const trial =
    batch?.trialBalanceLines ??
    lines.filter((r) => ['general', 'banks', 'cash'].includes(lineSection(r)));
  const customers =
    batch?.customerLines ?? lines.filter((r) => lineSection(r) === 'customers');
  const suppliers =
    batch?.supplierLines ?? lines.filter((r) => lineSection(r) === 'suppliers');
  const upload =
    step === 0
      ? 'رفع ميزان المراجعة Excel'
      : step === 1
        ? 'رفع تفاصيل العملاء والبوالص'
        : 'رفع ملف أعمار الذمم والباتشات';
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
      إضافة سطر يدوي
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
                حذف السطر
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
          title="بانتظار واجهة الاستيراد الخاصة بالجلسة"
          className={btn}
        >
          <Upload size={16} />
          {upload}
        </button>
        {step === 0 && (
          <button
            type="button"
            disabled={!openingImportsApi.downloadTrialBalanceTemplate.available}
            title="بانتظار نموذج الخادم"
            className={btn}
          >
            <Download size={16} />
            تحميل نموذج الميزان
          </button>
        )}
        {manual}
      </div>
      {!available && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          رفع الملفات{step === 0 ? ' وتحميل النموذج' : ''} بانتظار واجهات الخادم
          الخاصة بجلسة الأرصدة الافتتاحية. لا توجد نتائج استيراد أو مطابقة
          افتراضية.
        </p>
      )}
      {step === 0 && (
        <>
          <p className="text-sm text-gray-500">
            تظهر الحسابات بعد الاستيراد أو الإضافة فقط. حسابات العملاء والموردين
            تحتاج تفصيلًا؛ لا تُضاف إجمالياتها مرة أخرى إلى القيد.
          </p>
          <OpeningTable
            rows={trial}
            columns={[
              ['كود الحساب', (r) => r.accountCode],
              [
                'اسم الحساب',
                (r) => r.accountNameAr ?? r.accountName ?? r.label,
              ],
              ['المستوى', (r) => r.level],
              ['مدين افتتاحي', (r) => <Amount value={r.openingDebit} />],
              ['دائن افتتاحي', (r) => <Amount value={r.openingCredit} />],
              [
                'مصدر السطر',
                (r) =>
                  batch?.trialBalanceLines?.includes(r)
                    ? 'ميزان المراجعة'
                    : source(r),
              ],
              [
                'الحالة',
                (r) =>
                  needsDetail(r) ? (
                    <span className="rounded bg-amber-50 px-2 py-1 text-amber-800">
                      تحتاج تفصيل
                    </span>
                  ) : (
                    (r.statusName ??
                    r.importStatus ??
                    (r.localKey ? 'غير محفوظ' : '—'))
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
            اختيار المتعامل باسم البوليصة من حسابات العملاء. يُحفظ حساب الترحيل
            والعميل والبوليصة كما أعادها الخادم.
          </p>
          <OpeningTable
            rows={customers}
            columns={[
              ['العميل', (r) => r.customerNameAr ?? r.customerName],
              [
                'البوليصة / المتعامل',
                (r) => r.policyNameAr ?? r.accountNameAr ?? r.policyName,
              ],
              [
                'حساب الترحيل',
                (r) =>
                  r.postingAccountNameAr ??
                  r.controlAccountNameAr ??
                  r.accountID,
              ],
              ['مدين افتتاحي', (r) => <Amount value={r.openingDebit} />],
              ['دائن افتتاحي', (r) => <Amount value={r.openingCredit} />],
              [
                'الحالة / مصدر البيانات',
                (r) =>
                  (r.importStatus ?? (r.localKey ? 'غير محفوظ' : 'محفوظ')) +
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
            المتبقي بالباتشات هو تفصيل رصيد المورد. لا تُكرر إجمالي المورد من
            الميزان؛ السطر المباشر للمورد دون باتشات فقط.
          </p>
          <OpeningTable
            rows={suppliers}
            columns={[
              ['المورد', (r) => r.supplierNameAr ?? r.supplierName],
              [
                'رقم الباتش',
                (r) => r.batchNumber ?? (r.localKey ? 'سطر مورد مباشر' : null),
              ],
              ['قيمة الباتش', (r) => <Amount value={r.batchAmount} />],
              ['المدفوع', (r) => <Amount value={r.paidAmount} />],
              ['المتبقي', (r) => <Amount value={r.remainingAmount} />],
              ['رصيد افتتاحي دائن', (r) => <Amount value={r.openingCredit} />],
              ['رصيد افتتاحي مدين', (r) => <Amount value={r.openingDebit} />],
              [
                'حالة الاستيراد',
                (r) =>
                  r.importStatus ??
                  (r.localKey ? 'إضافة يدوية — غير محفوظ' : '—'),
              ],
              ...removeColumn,
            ]}
          />
        </>
      )}
    </div>
  );
}
