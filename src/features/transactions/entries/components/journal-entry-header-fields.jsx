import { Controller } from 'react-hook-form';
import FormInput from '../../../../shared/ui/input';
import DateInput from '../../../../shared/ui/date-input';
import CurrencyExchangeInput from './currency-exchange-input';
import { useJournalEntryTypes } from '../hooks/entries.queries';
import { getErrorMessage } from '../../../../shared/lib/toast';

// Grid of the entry header fields (date, type, reference, status, currency)
const JournalEntryHeaderFields = ({
  control,
  errors,
  register,
  statusOptions,
  currencyOptions,
  watchedExchangeRate,
  readOnly,
  handleExchangeRateChange,
}) => {
  const types = useJournalEntryTypes();
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Controller
        name="entryDate"
        control={control}
        render={({ field }) => (
          <DateInput
            label="التاريخ"
            value={field.value ?? ''}
            onChange={field.onChange}
            required
            error={errors.entryDate?.message}
          />
        )}
      />

      <Controller
        name="journalType"
        control={control}
        render={({ field }) => (
          <FormInput
            as="select"
            label="نوع القيد"
            placeholder={
              types.isPending ? 'جاري تحميل أنواع القيود...' : 'اختر نوع القيد'
            }
            value={field.value ?? ''}
            onChange={field.onChange}
            required
            disabled={
              readOnly ||
              types.isPending ||
              types.isError ||
              !types.data?.length
            }
            error={
              errors.journalType?.message ||
              (types.isError
                ? getErrorMessage(types.error, 'تعذر تحميل أنواع القيود')
                : !types.isPending && !types.data?.length
                  ? 'لا توجد أنواع قيود متاحة'
                  : undefined)
            }
          >
            {(types.data ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </FormInput>
        )}
      />

      {types.isError && (
        <button
          type="button"
          onClick={() => types.refetch()}
          className="self-end text-sm text-primary underline"
        >
          إعادة تحميل أنواع القيود
        </button>
      )}
      <FormInput
        label="رقم المرجع"
        placeholder="أدخل رقم المرجع"
        {...register('referenceNumber')}
      />

      <Controller
        name="currencyID"
        control={control}
        render={({ field }) => (
          <CurrencyExchangeInput
            currencyValue={field.value ?? ''}
            exchangeRateValue={watchedExchangeRate ?? ''}
            onCurrencyChange={field.onChange}
            onExchangeRateChange={(e) => handleExchangeRateChange(e)}
            currencyOptions={currencyOptions}
            disabled={readOnly}
          />
        )}
      />

      <Controller
        name="statusID"
        control={control}
        render={({ field }) => (
          <FormInput
            as="select"
            label="الحالة"
            placeholder="اختر الحالة"
            value={field.value ?? ''}
            onChange={field.onChange}
            required
            error={errors.statusID?.message}
          >
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </FormInput>
        )}
      />

      <FormInput
        as="textarea"
        label="الوصف عربي"
        placeholder="أدخل وصف القيد بالعربية"
        containerClass="md:col-span-2 xl:col-span-3"
        readOnly={readOnly}
        {...register('description')}
      />
    </div>
  );
};

export default JournalEntryHeaderFields;
