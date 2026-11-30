import { Controller } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import NormalSelect from '../../../../../shared/ui/NormalSelect';
import FormInput from '../../../../../shared/ui/input';

import { useTaxes } from '../hooks/invoices.queries';

const InvoiceTaxes = ({
  control,
  fields,
  append,
  remove,
  setValue,
  errors,
  taxAmounts = [],
}) => {
  const { data: taxes = [], isLoading, isError } = useTaxes();
  const taxOptions = taxes
    .filter(
      (tax) =>
        tax.isActive ||
        fields.some((row) => String(row.taxID) === String(tax.taxID))
    )
    .map((tax) => ({
      value: String(tax.taxID),
      label: tax.nameAr || tax.nameEn || tax.taxCode,
    }));
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gray-900">الضرائب</h2>
        <button
          type="button"
          onClick={() => append({ taxID: '', rate: '0', isAdded: true })}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90"
        >
          <Plus size={16} />
          إضافة ضريبة
        </button>
      </div>
      <p className="text-sm text-gray-500">
        حدد نوع الضريبة ونسبتها وإضافتها أو خصمها من الإجمالي، ثم فعّل الضريبة
        للخدمات المطلوبة في الجدول.
      </p>
      {isError && (
        <p role="alert" className="text-sm text-red-500">
          تعذر تحميل الضرائب. أعد تحميل الصفحة وحاول مرة أخرى.
        </p>
      )}
      {fields.map((row, index) => (
        <div
          key={row.id}
          className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto_minmax(0,1fr)_auto]"
        >
          <Controller
            name={`taxes.${index}.taxID`}
            control={control}
            render={({ field }) => (
              <NormalSelect
                {...field}
                label="نوع الضريبة"
                required
                options={taxOptions}
                disabled={isLoading}
                error={errors.taxes?.[index]?.taxID?.message}
                onChange={(event) => {
                  field.onChange(event);
                  const tax = taxes.find(
                    (tax) => String(tax.taxID) === event.target.value
                  );
                  setValue(`taxes.${index}.rate`, String(tax?.rate ?? 0), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                  setValue(
                    `taxes.${index}.isAdded`,
                    tax?.taxType !== 'Withholding',
                    {
                      shouldDirty: true,
                      shouldValidate: true,
                    }
                  );
                }}
              />
            )}
          />
          <Controller
            name={`taxes.${index}.rate`}
            control={control}
            render={({ field }) => (
              <FormInput
                {...field}
                id={`invoice-tax-rate-${index}`}
                label="نسبة الضريبة %"
                type="number"
                min="0"
                max="100"
                step="any"
                required
                error={errors.taxes?.[index]?.rate?.message}
                onFocus={(event) => event.target.select()}
              />
            )}
          />
          <Controller
            name={`taxes.${index}.isAdded`}
            control={control}
            render={({ field }) => (
              <div>
                <span
                  id={`invoice-tax-direction-${index}`}
                  className="mb-1 block font-medium text-gray-700 text-[15px]"
                >
                  التأثير على الإجمالي
                </span>
                <button
                  ref={field.ref}
                  type="button"
                  role="switch"
                  aria-checked={field.value}
                  aria-labelledby={`invoice-tax-direction-${index}`}
                  onBlur={field.onBlur}
                  onClick={() => field.onChange(!field.value)}
                  className="flex min-h-10 items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${!field.value ? 'bg-red-500' : 'bg-primary'}`}
                  >
                    <span
                      className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${!field.value ? 'translate-x-0' : 'translate-x-5'}`}
                    />
                  </span>
                  <span className="whitespace-nowrap">
                    {!field.value ? 'خصم من الإجمالي' : 'إضافة إلى الإجمالي'}
                  </span>
                </button>
              </div>
            )}
          />
          <FormInput
            id={`invoice-tax-amount-${index}`}
            label="مبلغ الضريبة"
            type="number"
            step="0.01"
            value={(taxAmounts[index] ?? 0).toFixed(2)}
            readOnly
            inputClass="bg-gray-50"
          />
          <button
            type="button"
            onClick={() => remove(index)}
            aria-label={`حذف الضريبة ${index + 1}`}
            className="justify-self-start rounded-lg p-2 text-red-600 xl:mt-7 hover:bg-red-50"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </section>
  );
};

export default InvoiceTaxes;
