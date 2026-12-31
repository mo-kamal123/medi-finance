import { useTransactionFormLanguage } from '../../use-transaction-form-language.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import FormInput from '../../../../shared/ui/input';
import DateInput from '../../../../shared/ui/date-input';
import SearchableSelect from '../../../../shared/ui/searchable-select';
import { useAllBankAccounts } from '../../../banking/banks/hooks/banks.queries';
import {
  buildAllBankAccountOptions,
  normalizeCollection,
} from '../shared/utils/pay-invoice-utils';
import InvoiceSummaryCards from '../shared/components/invoice-summary-cards';
import InvoiceTaxes from '../shared/components/invoice-taxes';
import InvoiceTotals from '../shared/components/invoice-totals';
import GeneralInvoiceDetailsTable from './general-invoice-details-table';
import { toast } from '../../../../shared/lib/toast';
import {
  buildGeneralInvoicePayload,
  calculateGeneralInvoiceTotals,
  generalInvoiceDefaults,
  generalInvoiceSchema,
} from './general-invoice-utils';
const GeneralInvoiceForm = ({
  initialData,
  onSubmit,
  isLoading,
  onTotalsChange,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const {
    data: accounts = [],
    isLoading: accountsLoading,
    isError: accountsError,
  } = useAllBankAccounts();
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
    trigger: triggerTransactionValidation,
  } = useForm({
    defaultValues: generalInvoiceDefaults(initialData),
    resolver: zodResolver(generalInvoiceSchema),
  });
  useTransactionFormLanguage(errors, triggerTransactionValidation);
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'details',
  });
  const taxFields = useFieldArray({
    control,
    name: 'taxes',
  });
  const taxes = useWatch({
    control,
    name: 'taxes',
  });
  const details = useWatch({
    control,
    name: 'details',
  });
  const paymentSource = useWatch({
    control,
    name: 'paymentSource',
  });
  const totals = calculateGeneralInvoiceTotals(details, taxes);
  useEffect(() => {
    if (initialData) reset(generalInvoiceDefaults(initialData));
  }, [initialData, reset]);
  useEffect(() => {
    onTotalsChange?.({
      totalAmount: totals.totalAmount,
      taxAmount: totals.taxAmount,
      totalDiscounts: 0,
      netAmount: totals.netAmount,
    });
  }, [onTotalsChange, totals.totalAmount, totals.taxAmount, totals.netAmount]);
  const input = (name, label, props = {}) => (
    <Controller
      key={name}
      name={name}
      control={control}
      render={({ field }) => (
        <FormInput
          {...field}
          label={label}
          error={errors[name]?.message}
          {...props}
        />
      )}
    />
  );
  return (
    <form
      noValidate
      onSubmit={handleSubmit(
        (data) => onSubmit(buildGeneralInvoicePayload(data)),
        () =>
          toast.error(
            transactionT(
              'labels.reviewTheRequiredFieldsAndErrorsShownInTheForm'
            )
          )
      )}
      className="min-w-0 space-y-6"
    >
      {!initialData && (
        <InvoiceSummaryCards showPayments={false} totals={totals} />
      )}
      <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
        <h2 className="mb-6 text-lg font-bold">
          {transactionT('labels.generalInvoiceDetails')}
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {input('invoiceNumber', transactionT('labels.invoiceNumber'), {
            required: true,
            placeholder: 'EXP-2026-0001',
          })}
          <Controller
            name="invoiceDate"
            control={control}
            render={({ field }) => (
              <DateInput
                {...field}
                label={transactionT('labels.invoiceDate')}
                required
                error={errors.invoiceDate?.message}
              />
            )}
          />
          <Controller
            name="paymentSource"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                {...field}
                label={transactionT('labels.paymentSource')}
                required
                error={errors.paymentSource?.message}
                onChange={(event) => {
                  field.onChange(event);
                  if (event.target.value === 'Cash')
                    setValue('bankAccountID', '', {
                      shouldValidate: true,
                    });
                }}
                options={[
                  {
                    value: 'Cash',
                    label: transactionT('labels.cash398'),
                  },
                  {
                    value: 'Bank',
                    label: transactionT('labels.bank399'),
                  },
                ]}
              />
            )}
          />
          {paymentSource === 'Bank' && (
            <Controller
              name="bankAccountID"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  {...field}
                  label={transactionT('labels.bankAccount')}
                  required
                  disabled={accountsLoading}
                  error={
                    errors.bankAccountID?.message ||
                    (accountsError
                      ? transactionT('labels.unableToLoadBankAccounts')
                      : undefined)
                  }
                  options={buildAllBankAccountOptions(
                    normalizeCollection(accounts)
                  )}
                />
              )}
            />
          )}
          {input('referenceNumber', transactionT('labels.referenceNumber401'))}
          {input('descriptionAr', transactionT('labels.description'), {
            as: 'textarea',
            containerClass: 'md:col-span-2',
          })}
        </div>
      </section>
      <InvoiceTaxes
        control={control}
        fields={taxFields.fields}
        append={taxFields.append}
        remove={taxFields.remove}
        setValue={setValue}
        errors={errors}
        taxAmounts={totals.taxAmounts}
      />
      <section className="min-w-0 rounded-xl border border-gray-200 bg-white p-4 sm:p-6">
        <GeneralInvoiceDetailsTable
          control={control}
          fields={fields}
          append={append}
          remove={remove}
          errors={errors}
          watchedDetails={details}
          taxes={taxes}
        />
      </section>
      <InvoiceTotals {...totals} isLoading={isLoading} showSummary={false} />
    </form>
  );
};
export default GeneralInvoiceForm;
