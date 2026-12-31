import { useTranslation as useTransactionTranslation } from 'react-i18next';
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
  const { t: transactionT } = useTransactionTranslation('transactions');
  const types = useJournalEntryTypes();
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Controller
        name="entryDate"
        control={control}
        render={({ field }) => (
          <DateInput
            label={transactionT('labels.date')}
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
            label={transactionT('labels.entryType')}
            placeholder={
              types.isPending
                ? transactionT('labels.loadingEntryTypes')
                : transactionT('labels.selectEntryType')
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
                ? getErrorMessage(
                    types.error,
                    transactionT('labels.unableToLoadEntryTypes')
                  )
                : !types.isPending && !types.data?.length
                  ? transactionT('labels.noEntryTypesAreAvailable')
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
          {transactionT('labels.reloadEntryTypes')}
        </button>
      )}
      <FormInput
        label={transactionT('labels.referenceNumber')}
        placeholder={transactionT('labels.enterTheReferenceNumber')}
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
            label={transactionT('labels.status')}
            placeholder={transactionT('labels.selectStatus')}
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
        label={transactionT('labels.arabicDescription')}
        placeholder={transactionT('labels.enterTheEntryDescriptionInArabic')}
        containerClass="md:col-span-2 xl:col-span-3"
        readOnly={readOnly}
        {...register('description')}
      />
    </div>
  );
};
export default JournalEntryHeaderFields;
