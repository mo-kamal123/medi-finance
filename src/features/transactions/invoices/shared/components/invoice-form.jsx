import { useTransactionFormLanguage } from '../../../use-transaction-form-language.js';
import { transactionName } from '../../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useEffect, useRef } from 'react';
import { Controller, useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

// -- UI primitives
import FormInput from '../../../../../shared/ui/input';
import DateInput from '../../../../../shared/ui/date-input';
import NormalSelect from '../../../../../shared/ui/NormalSelect';
import PartySearchSelect from '../../../../../shared/ui/party-search-select';
import { toast } from '../../../../../shared/lib/toast';

// -- Domain logic
import { invoiceSchema } from '../validation/invoice.validation';
import {
  useNextInvoiceNumber,
  useInvoiceStatuses,
} from '../hooks/invoices.queries';
import useDropdowns from '../hooks/dropdowns';
import {
  buildInvoicePayload,
  defaultValues,
  INVOICE_STATUS_OPTIONS,
  mapInvoiceToFormValues,
  resolveInvoiceStatusId,
} from '../utils/mapInvoiceToFormValues';
import {
  calculateTotals,
  buildStatusOptions,
  getDefaultInvoiceTypeId,
  applyInvoiceTaxes,
} from '../utils/invoice-form-utils';

// -- Composed sub-components
import InvoiceDetailsTable from './invoice-details-table';
import InvoiceTotals from './invoice-totals';
import InvoiceSummaryCards from './invoice-summary-cards';
import InvoiceTaxes from './invoice-taxes';

// Constants

const EMPTY_INVOICE = {};
const EMPTY_STATUSES = [];

// InvoiceForm

const InvoiceForm = ({
  initialData = EMPTY_INVOICE,
  onSubmit,
  isLoading,
  invoiceType,
  onTotalsChange,
  initialParty,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const useInvoiceTaxes = invoiceType !== 'supplier';
  // Derived state
  const isEditMode = Boolean(initialData?.invoiceID);
  const useCustomerAccounts = invoiceType === 'customer' && !isEditMode;

  // Data fetching
  const { invoiceTypes, productsServices } = useDropdowns();
  const { data: nextInvoiceNumberData } = useNextInvoiceNumber(!isEditMode);
  const { data: invoiceStatuses = EMPTY_STATUSES } = useInvoiceStatuses();

  // Status option mapping
  const statusOptions = buildStatusOptions(
    invoiceStatuses,
    INVOICE_STATUS_OPTIONS
  );

  // React Hook Form
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors, isDirty },
    trigger: triggerTransactionValidation,
  } = useForm({
    defaultValues: isEditMode
      ? mapInvoiceToFormValues(initialData, invoiceStatuses)
      : {
          ...defaultValues,
          ...(initialParty?.type === invoiceType && invoiceType === 'customer'
            ? {
                customerAccountCode: initialParty.accountCode || '',
              }
            : initialParty?.type === invoiceType && invoiceType === 'supplier'
              ? {
                  supplierID: initialParty.id,
                }
              : {}),
        },
    resolver: zodResolver(invoiceSchema),
    shouldUnregister: false,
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

  // Watched values & derived totals
  const watchedDetails = useWatch({
    control,
    name: 'details',
  });
  const watchedDiscountAmount = useWatch({
    control,
    name: 'discountAmount',
  });
  const watchedTaxAmount = useWatch({
    control,
    name: 'taxAmount',
  });
  const watchedTaxes = useWatch({
    control,
    name: 'taxes',
  });
  const configuredTaxes = applyInvoiceTaxes(watchedDetails, watchedTaxes);
  const displayedDetails = !useInvoiceTaxes
    ? watchedDetails
    : configuredTaxes.details;
  const taxAmount = !useInvoiceTaxes
    ? Number(watchedTaxAmount) || 0
    : configuredTaxes.taxAmount;
  const watchedInvoiceDate = useWatch({
    control,
    name: 'invoiceDate',
  });
  const watchedDueDate = useWatch({
    control,
    name: 'dueDate',
  });
  const isDueBeforeIssue = Boolean(
    watchedInvoiceDate && watchedDueDate && watchedDueDate < watchedInvoiceDate
  );
  const dueDateError =
    errors.dueDate?.message ||
    (isDueBeforeIssue
      ? transactionT('labels.theDueDateCannotBeBeforeTheIssueDate')
      : undefined);
  const { totalAmount, totalDiscounts, netAmount } = calculateTotals(
    displayedDetails,
    watchedDiscountAmount,
    taxAmount
  );
  useEffect(() => {
    if (
      !isDirty &&
      !initialData.details?.length &&
      !initialData.invoiceDetails?.length
    )
      return;
    onTotalsChange?.({
      totalAmount,
      totalDiscounts,
      netAmount,
      taxAmount,
    });
  }, [
    onTotalsChange,
    totalAmount,
    totalDiscounts,
    netAmount,
    taxAmount,
    initialData,
    isDirty,
  ]);

  // Side-effects
  const hasSetInvoiceNumber = useRef(false);
  const nextInvoiceNumber =
    nextInvoiceNumberData?.data?.nextInvoiceNumber ??
    nextInvoiceNumberData?.nextInvoiceNumber;
  useEffect(() => {
    if (isEditMode) return;
    const defaultTypeId = getDefaultInvoiceTypeId(invoiceTypes, invoiceType);
    setValue('invoiceTypeID', defaultTypeId);
    setValue(
      'statusId',
      resolveInvoiceStatusId(
        {
          status: 'Draft',
        },
        invoiceStatuses
      )
    );
  }, [
    isEditMode,
    invoiceTypes,
    invoiceType,
    invoiceStatuses,
    getValues,
    setValue,
  ]);

  /** Auto-populate the next invoice number in create mode. */
  useEffect(() => {
    if (
      !isEditMode &&
      nextInvoiceNumber != null &&
      nextInvoiceNumber !== '' &&
      !hasSetInvoiceNumber.current
    ) {
      if (!getValues('invoiceNumber')) {
        setValue('invoiceNumber', String(nextInvoiceNumber));
      }
      hasSetInvoiceNumber.current = true;
    }
  }, [isEditMode, nextInvoiceNumber, getValues, setValue]);

  /** Populate form with server data when editing. */
  useEffect(() => {
    if (isEditMode && initialData?.invoiceID) {
      reset(mapInvoiceToFormValues(initialData, invoiceStatuses));
    }
  }, [isEditMode, initialData, initialData?.invoiceID, invoiceStatuses, reset]);

  /** Clear the "other" party field when the invoice type changes. */
  useEffect(() => {
    if (!invoiceType) return;
    if (invoiceType === 'customer') setValue('supplierID', '');
    if (invoiceType === 'supplier') setValue('customerID', '');
  }, [invoiceType, setValue]);

  // Option lists
  const productOptions =
    productsServices?.map((product) => ({
      value: String(product.id ?? product.productServiceID ?? ''),
      label:
        transactionName(product, 'productServiceName') ||
        transactionName(product),
    })) || [];

  // Submit handler
  const handleFormSubmit = handleSubmit(
    (data) =>
      onSubmit(
        buildInvoicePayload(
          !useInvoiceTaxes
            ? data
            : {
                ...data,
                ...applyInvoiceTaxes(data.details, data.taxes),
              },
          {
            isEditMode,
            useInvoiceTaxes,
          }
        )
      ),
    (validationErrors) => {
      if (!isEditMode && validationErrors.invoiceNumber) {
        toast.error(
          transactionT(
            'labels.unableToLoadTheAutomaticInvoiceNumberReloadThePage'
          )
        );
      } else if (!isEditMode && validationErrors.invoiceTypeID) {
        toast.error(
          transactionT(
            'labels.unableToDetermineTheInvoiceTypeAutomaticallyCheckTheInvoice'
          )
        );
      } else {
        toast.error(
          transactionT(
            'labels.unableToSaveTheInvoiceReviewTheRequiredFieldsAnd'
          )
        );
      }
    }
  );

  // JSX
  return (
    <form onSubmit={handleFormSubmit} className="space-y-8">
      {!isEditMode && (
        <InvoiceSummaryCards
          showPayments={false}
          totals={{
            totalAmount,
            totalDiscounts,
            netAmount,
            taxAmount,
          }}
        />
      )}
      {/* Header fields */}
      <section
        className={
          isEditMode ? '' : 'rounded-xl border border-gray-200 bg-white p-6'
        }
      >
        {!isEditMode && (
          <h2 className="mb-6 text-lg font-bold text-gray-900">
            {transactionT('labels.invoiceInformation')}
          </h2>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {isEditMode && (
            <Controller
              name="invoiceNumber"
              control={control}
              render={({ field }) => (
                <FormInput
                  label={transactionT('labels.invoiceNumber')}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.invoiceNumber?.message}
                  required
                />
              )}
            />
          )}

          {isEditMode && (
            <Controller
              name="invoiceTypeID"
              control={control}
              render={({ field }) => (
                <NormalSelect
                  label={transactionT('labels.invoiceType')}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.invoiceTypeID?.message}
                  required
                  options={[
                    {
                      value: '',
                      label: transactionT('labels.select'),
                    },
                    ...(invoiceTypes?.map((t) => ({
                      value: String(t.invoiceTypeID),
                      label:
                        transactionName(t, 'name') ||
                        transactionName(t, 'invoiceTypeName') ||
                        t.nameEn,
                    })) || []),
                  ]}
                />
              )}
            />
          )}

          <Controller
            name="invoiceDate"
            control={control}
            render={({ field }) => (
              <DateInput
                label={transactionT('labels.issueDate')}
                error={errors.invoiceDate?.message}
                required
                {...field}
              />
            )}
          />
          <Controller
            name="dueDate"
            control={control}
            render={({ field }) => (
              <DateInput
                label={transactionT('labels.dueDate')}
                error={dueDateError}
                required
                minDate={watchedInvoiceDate || undefined}
                {...field}
              />
            )}
          />

          {invoiceType !== 'supplier' && (
            <Controller
              name={useCustomerAccounts ? 'customerAccountCode' : 'customerID'}
              control={control}
              render={({ field }) => (
                <div>
                  <label className="mb-1 block font-medium text-gray-700 text-[15px]">
                    {transactionT('labels.customer')}
                    <span className="text-red-500 ms-1"> *</span>
                  </label>
                  <PartySearchSelect
                    type="customer"
                    customerAccounts={useCustomerAccounts}
                    customerStatus={
                      invoiceType === 'customer' ? 'Activated' : undefined
                    }
                    value={field.value ?? ''}
                    selectedOption={{
                      value: useCustomerAccounts
                        ? initialParty?.accountCode
                        : initialData.customerID,
                      label:
                        transactionName(initialData, 'customerName') ||
                        initialData.customerName ||
                        initialData.customerNameEn ||
                        initialParty?.name ||
                        '',
                    }}
                    onChange={(event) => {
                      field.onChange(event.target.value);
                      if (event.target.value) {
                        setValue('supplierID', '');
                      }
                    }}
                    onBlur={field.onBlur}
                    error={
                      useCustomerAccounts
                        ? errors.customerAccountCode?.message
                        : errors.customerID?.message
                    }
                    placeholder={transactionT(
                      'labels.searchForACustomerByName'
                    )}
                  />
                </div>
              )}
            />
          )}

          {invoiceType !== 'customer' && (
            <Controller
              name="supplierID"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="mb-1 block font-medium text-gray-700 text-[15px]">
                    {transactionT('labels.supplier')}
                    <span className="text-red-500 ms-1"> *</span>
                  </label>
                  <PartySearchSelect
                    type="supplier"
                    value={field.value ?? ''}
                    selectedOption={{
                      value: initialData.supplierID ?? initialParty?.id,
                      label:
                        transactionName(initialData, 'supplierName') ||
                        initialData.supplierName ||
                        initialData.supplierNameEn ||
                        initialParty?.name ||
                        '',
                    }}
                    onChange={(event) => {
                      field.onChange(event.target.value);
                      if (event.target.value) {
                        setValue('customerID', '');
                      }
                    }}
                    onBlur={field.onBlur}
                    error={errors.supplierID?.message}
                    placeholder={transactionT(
                      'labels.searchForASupplierByName'
                    )}
                  />
                </div>
              )}
            />
          )}

          {!useInvoiceTaxes && (
            <Controller
              name="taxAmount"
              control={control}
              render={({ field }) => (
                <FormInput
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  label={transactionT('labels.taxAmount')}
                  value={field.value ?? ''}
                  onChange={(event) => {
                    const raw = event.target.value;
                    field.onChange(
                      raw === '' ? '' : raw.replace(/^0+(?=\d)/, '')
                    );
                  }}
                  onFocus={(event) => event.target.select()}
                  onBlur={field.onBlur}
                  error={errors.taxAmount?.message}
                />
              )}
            />
          )}
          <Controller
            name="discountAmount"
            control={control}
            render={({ field }) => (
              <FormInput
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                label={transactionT('labels.discount438')}
                value={field.value ?? ''}
                onChange={(event) => {
                  const raw = event.target.value;
                  field.onChange(
                    raw === '' ? '' : raw.replace(/^0+(?=\d)/, '')
                  );
                }}
                onFocus={(event) => event.target.select()}
                onBlur={field.onBlur}
                error={errors.discountAmount?.message}
              />
            )}
          />

          {isEditMode && (
            <Controller
              name="statusId"
              control={control}
              render={({ field }) => (
                <NormalSelect
                  label={transactionT('labels.status')}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.statusId?.message}
                  required
                  options={[
                    {
                      value: '',
                      label: transactionT('labels.select'),
                    },
                    ...statusOptions.map((status) => ({
                      value: status.value,
                      label: status.label,
                    })),
                  ]}
                />
              )}
            />
          )}
          <Controller
            name="descriptionAr"
            control={control}
            render={({ field }) => (
              <FormInput
                {...field}
                id="invoice-description"
                label={transactionT('labels.notes')}
                value={field.value ?? ''}
                as="textarea"
                rows={4}
                containerClass="md:col-span-2"
                error={errors.descriptionAr?.message}
              />
            )}
          />
        </div>
      </section>

      {useInvoiceTaxes && (
        <InvoiceTaxes
          control={control}
          taxAmounts={configuredTaxes.taxAmounts}
          fields={taxFields.fields}
          append={taxFields.append}
          remove={taxFields.remove}
          setValue={setValue}
          errors={errors}
        />
      )}

      {/* Detail rows */}
      <section
        className={
          isEditMode ? '' : 'rounded-xl border border-gray-200 bg-white p-6'
        }
      >
        <InvoiceDetailsTable
          control={control}
          fields={fields}
          append={append}
          remove={remove}
          errors={errors}
          watchedDetails={displayedDetails}
          productOptions={productOptions}
          showTaxAndDiscount={!useInvoiceTaxes}
        />
      </section>

      {/* Totals & submit  */}
      <InvoiceTotals
        totalAmount={totalAmount}
        totalDiscounts={totalDiscounts}
        netAmount={netAmount}
        isLoading={isLoading}
        disabled={isDueBeforeIssue}
        showSummary={false}
      />
    </form>
  );
};
export default InvoiceForm;
