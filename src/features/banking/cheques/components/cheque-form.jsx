import { useBankingFormLanguage } from '../../use-banking-form-language.js';
import { bankingT, bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm, useWatch, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearchParams } from 'react-router-dom';
import FormInput from '../../../../shared/ui/input';
import DateInput from '../../../../shared/ui/date-input';
import Toggle from '../../../../shared/ui/toggle';
import NormalSelect from '../../../../shared/ui/NormalSelect';
import PartySearchSelect from '../../../../shared/ui/party-search-select';
import ChequeInvoiceSelector from './cheque-invoice-selector';
import PaymentChequeRows from './payment-cheque-rows';
import CostCenterSearchSelect from '../../../transactions/entries/components/cost-center-search-select';
import {
  emptyPaymentCheque,
  buildChequePayload,
  buildPaymentChequesPayload,
  totalInvoicePayments,
  getChequeErrorMessage,
  getChequeInvoiceParty,
} from '../utils/cheque-payload';
import { useCreateCheque } from '../hooks/cheques.mutations';
import {
  useChequeBanks,
  useChequeCurrencies,
  useEgyptChequeBanks,
} from '../hooks/cheques.queries';
import { useBankAccounts } from '../../banks/hooks/banks.queries';
import {
  chequeSchema,
  paymentChequesSchema,
} from '../validation/cheque.validation';
const toDateValue = (value) => {
  if (!value) return '';
  return String(value).split('T')[0];
};
const getInitialValues = (defaultValues) => {
  const rawType = String(
    defaultValues?.transactionType ?? defaultValues?.type ?? ''
  );
  const derivedChequeType =
    rawType === 'PAYMENT' || rawType === '1'
      ? '1'
      : rawType === 'RECEIPT' || rawType === '0'
        ? '0'
        : defaultValues?.chequeType != null
          ? String(defaultValues.chequeType)
          : '0';
  const initialParty = getChequeInvoiceParty(defaultValues, derivedChequeType);
  const initialPartyFields = initialParty
    ? {
        [derivedChequeType === '0' ? 'customerID' : 'supplierID']:
          initialParty.id,
        partyName: initialParty.name,
      }
    : {};
  return {
    chequeType: derivedChequeType,
    cheques: [emptyPaymentCheque()],
    chequeNumber: defaultValues?.chequeNumber ?? '',
    receiptDate: toDateValue(
      defaultValues?.receiptDate || defaultValues?.chequeDate
    ),
    dueDate: toDateValue(defaultValues?.dueDate),
    voucherDate: toDateValue(defaultValues?.voucherDate),
    amount: defaultValues?.amount ?? '',
    currencyID: defaultValues?.currencyID
      ? String(defaultValues.currencyID)
      : '1',
    exchangeRate: defaultValues?.exchangeRate ?? 1,
    customerID: defaultValues?.customerID
      ? String(defaultValues.customerID)
      : defaultValues?.clientID
        ? String(defaultValues.clientID)
        : '',
    supplierID: defaultValues?.supplierID
      ? String(defaultValues.supplierID)
      : defaultValues?.providerID
        ? String(defaultValues.providerID)
        : '',
    bankID: defaultValues?.bankID ? String(defaultValues.bankID) : '',
    bankAccountID: defaultValues?.bankAccountID
      ? String(defaultValues.bankAccountID)
      : '',
    bankBranchName: defaultValues?.bankBranchName ?? '',
    cardNumber: defaultValues?.cardNumber ?? '',
    underDeliveryAccountID: defaultValues?.underDeliveryAccountID
      ? String(defaultValues.underDeliveryAccountID)
      : '',
    collectionAccountID: defaultValues?.collectionAccountID
      ? String(defaultValues.collectionAccountID)
      : '',
    counterAccountID: defaultValues?.counterAccountID
      ? String(defaultValues.counterAccountID)
      : '',
    costCenterID: defaultValues?.costCenterID
      ? String(defaultValues.costCenterID)
      : '',
    invoiceAllocationMode: 'partial',
    invoicePayments: Array.isArray(defaultValues?.invoicePayments)
      ? defaultValues.invoicePayments.map((payment) => ({
          ...initialPartyFields,
          ...payment,
          invoiceID: Number(payment.invoiceID),
          amount: payment.amount,
        }))
      : defaultValues?.invoiceID
        ? [
            {
              ...initialPartyFields,
              invoiceID: Number(defaultValues.invoiceID),
              invoiceNumber: defaultValues.invoiceNumber,
              amount: defaultValues.amount,
            },
          ]
        : [],
    isNonCashable: defaultValues?.isNonCashable ?? false,
    isBearerOnly: defaultValues?.isBearerOnly ?? false,
    hasAttachmentPage: defaultValues?.hasAttachmentPage ?? false,
    beneficiaryName: defaultValues?.beneficiaryName ?? '',
    statusID: defaultValues?.statusID ? String(defaultValues.statusID) : '',
    branchName: defaultValues?.branchName ?? '',
    notes: defaultValues?.notes ?? '',
  };
};
const SectionHeader = ({ title }) => {
  useBankingTranslation('banking');
  return (
    <div className="flex items-center gap-2 mb-8">
      <p className="text-lg font-bold">-</p>
      <h3 className="text-base font-bold text-gray-700 whitespace-nowrap">
        {title}
      </h3>
    </div>
  );
};
const toOptions = (list, valueKey, labelKey) => {
  if (!Array.isArray(list))
    return [
      {
        value: '',
        get label() {
          return bankingT('banking:labels.select');
        },
      },
    ];
  return [
    {
      value: '',
      get label() {
        return bankingT('banking:labels.select');
      },
    },
    ...list.map((item) => ({
      value: String(item[valueKey] ?? ''),
      get label() {
        return (
          bankingName(item, labelKey.replace(/Ar$/, '')) || item[labelKey] || ''
        );
      },
    })),
  ];
};
const ChequeForm = ({
  defaultValues,
  mode = 'create',
  onSubmit,
  isPending,
  activeTab,
  invoiceSelectionContainer,
  onBatchModeChange,
}) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const bankIdFromUrl = searchParams.get('bankId');
  const createMutation = useCreateCheque();
  const { data: banks = [] } = useChequeBanks();
  const { data: currencies = [] } = useChequeCurrencies();
  const isViewMode = mode === 'view';
  const [isResolvingInvoice, setIsResolvingInvoice] = useState(false);
  const formDefaults = useMemo(
    () => getInitialValues(defaultValues),
    [defaultValues]
  );
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
    trigger: triggerBankingValidation,
  } = useForm({
    defaultValues: formDefaults,
    resolver: (values, context, options) =>
      zodResolver(
        mode === 'create' && values.chequeType === '1'
          ? paymentChequesSchema
          : chequeSchema
      )(values, context, options),
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });
  useBankingFormLanguage(errors, triggerBankingValidation);
  const {
    fields: chequeFields,
    append: appendCheque,
    remove: removeCheque,
  } = useFieldArray({
    control,
    name: 'cheques',
  });
  const [selectedChequeId, setSelectedChequeId] = useState(null);
  const selectedChequeIndex = Math.max(
    0,
    chequeFields.findIndex((row) => row.id === selectedChequeId)
  );
  const activeChequeId = chequeFields[selectedChequeIndex]?.id;
  const cheques =
    useWatch({
      control,
      name: 'cheques',
    }) ?? [];
  const chequeType = useWatch({
    control,
    name: 'chequeType',
  });
  const isBatchPayment = mode === 'create' && chequeType === '1';
  useEffect(() => {
    onBatchModeChange?.(isBatchPayment);
  }, [isBatchPayment, onBatchModeChange]);
  const customerID = useWatch({
    control,
    name: 'customerID',
  });
  const supplierID = useWatch({
    control,
    name: 'supplierID',
  });
  const singleInvoicePayments =
    useWatch({
      control,
      name: 'invoicePayments',
    }) ?? [];
  const invoicePayments = isBatchPayment
    ? (cheques[selectedChequeIndex]?.invoicePayments ?? [])
    : singleInvoicePayments;
  const allInvoicePayments = isBatchPayment
    ? cheques.flatMap((row) => row.invoicePayments ?? [])
    : invoicePayments;
  const partyID = chequeType === '0' ? customerID : supplierID;
  const watchedBankID = useWatch({
    control,
    name: 'bankID',
  });
  const { data: bankAccountsRes = [], isLoading: loadingBankAccounts } =
    useBankAccounts(
      chequeType === '0' || isBatchPayment ? watchedBankID : undefined
    );
  const {
    data: egyptBanks = [],
    isLoading: loadingPaymentBanks,
    isError: paymentBanksError,
  } = useEgyptChequeBanks(chequeType === '1');
  const paymentBankOptions = (() => {
    const options = egyptBanks.map((bank) => ({
      value: String(bank.bankID ?? bank.id),
      label:
        bankingName(bank, 'bankName') ||
        bank.bankNameEn ||
        bankingName(bank, 'name') ||
        bank.name ||
        String(bank.bankID ?? bank.id),
    }));
    if (
      defaultValues?.bankID &&
      !options.some((option) => option.value === String(defaultValues.bankID))
    ) {
      options.push({
        value: String(defaultValues.bankID),
        label:
          bankingName(defaultValues, 'bankName') ||
          defaultValues.bankNameEn ||
          String(defaultValues.bankID),
      });
    }
    return options;
  })();
  const bankAccountOptions = (() => {
    const list = Array.isArray(bankAccountsRes) ? bankAccountsRes : [];
    return list.map((a) => ({
      value: String(a.bankAccountID ?? a.id ?? ''),
      label:
        a.accountNumberWithBranch ||
        a.accountNumber ||
        bankingName(a, 'accountName') ||
        String(a.bankAccountID ?? a.id ?? ''),
    }));
  })();
  useEffect(() => {
    if (
      chequeType !== '0' ||
      !bankIdFromUrl ||
      isViewMode ||
      mode === 'edit' ||
      !Array.isArray(banks) ||
      banks.length === 0
    ) {
      return;
    }
    const exists = banks.some(
      (b) => String(b.bankID) === String(bankIdFromUrl)
    );
    if (exists) {
      setValue('bankID', String(bankIdFromUrl));
    }
  }, [bankIdFromUrl, banks, setValue, isViewMode, mode, chequeType]);
  const bankOptions = toOptions(banks, 'bankID', 'bankNameAr');
  const currencyOptions = toOptions(currencies, 'currencyID', 'currencyNameAr');
  const clearInvoicePayments = () => {
    setValue('invoicePayments', [], {
      shouldDirty: true,
      shouldValidate: true,
    });
    createMutation.reset();
  };
  const handleInvoicePaymentsChange = (payments) => {
    setValue('invoiceAllocationMode', 'partial');
    if (payments.length) {
      const party = getChequeInvoiceParty(payments[0], chequeType);
      if (party) {
        setValue(
          chequeType === '0' ? 'customerID' : 'supplierID',
          String(party.id),
          {
            shouldDirty: true,
            shouldValidate: true,
          }
        );
        setValue(chequeType === '0' ? 'supplierID' : 'customerID', '');
        const beneficiaryField = isBatchPayment
          ? `cheques.${selectedChequeIndex}.beneficiaryName`
          : 'beneficiaryName';
        if (chequeType === '1' && !getValues(beneficiaryField)?.trim()) {
          setValue(beneficiaryField, party.name, {
            shouldDirty: true,
            shouldValidate: true,
          });
        }
      }
      setValue('currencyID', '1', {
        shouldValidate: true,
      });
      setValue('exchangeRate', 1, {
        shouldValidate: true,
      });
    }
    setValue(
      isBatchPayment
        ? `cheques.${selectedChequeIndex}.invoicePayments`
        : 'invoicePayments',
      payments,
      {
        shouldDirty: true,
        shouldValidate: true,
      }
    );
    setValue(
      isBatchPayment ? `cheques.${selectedChequeIndex}.amount` : 'amount',
      payments.length ? totalInvoicePayments(payments) : '',
      {
        shouldDirty: true,
        shouldValidate: true,
      }
    );
    createMutation.reset();
  };
  const handleFormSubmit = (data) => {
    const payload = isBatchPayment
      ? buildPaymentChequesPayload(data)
      : buildChequePayload(data);
    if (onSubmit) {
      onSubmit(payload);
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => navigate('/cheques'),
      });
    }
  };
  const renderDate = (name, label, required) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <DateInput
          label={label}
          required={required}
          error={errors[name]?.message}
          readOnly={isViewMode}
          {...field}
        />
      )}
    />
  );
  const renderSelect = (name, label, options, opts = {}) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <NormalSelect
          label={label}
          required={opts.required}
          value={field.value ?? ''}
          onChange={(e) => {
            field.onChange(e.target.value);
            opts.onChange?.(e.target.value);
          }}
          onBlur={field.onBlur}
          error={opts.error ?? errors[name]?.message}
          disabled={isViewMode || opts.disabled}
          options={options}
          placeholder={opts.placeholder ?? bankT('labels.select')}
        />
      )}
    />
  );
  const isTabMode = !!activeTab;
  const invoiceSelector =
    mode === 'create' || invoicePayments.length > 0 ? (
      <div className="space-y-3">
        {isBatchPayment && (
          <NormalSelect
            label={bankT('labels.applyInvoicesToCheque')}
            value={activeChequeId ?? ''}
            onChange={(event) => setSelectedChequeId(event.target.value)}
            options={chequeFields.map((row, index) => ({
              value: row.id,
              label: bankT('labels.cheque269', {
                value1: index + 1,
                value2: cheques[index]?.chequeNumber
                  ? ` - ${cheques[index].chequeNumber}`
                  : '',
              }),
            }))}
          />
        )}
        <ChequeInvoiceSelector
          key={`${chequeType}-${partyID || ''}-${isBatchPayment ? activeChequeId : ''}`}
          chequeType={chequeType}
          payments={invoicePayments}
          onChange={handleInvoicePaymentsChange}
          onLoadingChange={setIsResolvingInvoice}
          errors={
            isBatchPayment
              ? errors.cheques?.[selectedChequeIndex]?.invoicePayments
              : errors.invoicePayments
          }
          selectedPartyID={isBatchPayment ? supplierID : undefined}
          disabled={mode !== 'create'}
        />
      </div>
    ) : null;
  const renderInfoTab = () => {
    const isReceipt = chequeType === '0';
    const partyField = isReceipt ? 'customerID' : 'supplierID';
    const partyLabel = isReceipt
      ? bankT('labels.customer')
      : bankT('labels.supplier');
    const defaultParty = getChequeInvoiceParty(defaultValues, chequeType);
    const selectedPartyOption = allInvoicePayments.length
      ? {
          value: partyID,
          label: allInvoicePayments[0].partyName,
        }
      : defaultParty
        ? {
            value: String(defaultParty.id),
            label: defaultParty.name,
          }
        : undefined;
    return (
      <div className="space-y-10">
        <div>
          <SectionHeader title={bankT('labels.basicChequeInformation')} />
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {!isBatchPayment && (
              <>
                <FormInput
                  label={bankT('labels.chequeNumber')}
                  required
                  {...register('chequeNumber')}
                  error={errors.chequeNumber?.message}
                  readOnly={isViewMode}
                  placeholder={bankT('labels.enterTheChequeNumber')}
                />
                <FormInput
                  type="number"
                  label={bankT('labels.value')}
                  required
                  {...register('amount')}
                  error={errors.amount?.message}
                  readOnly={isViewMode}
                  step="0.01"
                  placeholder={bankT('labels.enterTheChequeAmount')}
                />
              </>
            )}
            {renderSelect(
              'chequeType',
              bankT('labels.chequeType'),
              [
                {
                  value: '0',
                  label: bankT('labels.receiptCheque'),
                },
                {
                  value: '1',
                  label: bankT('labels.paymentCheque'),
                },
              ],
              {
                required: true,
                disabled: mode !== 'create' && invoicePayments.length > 0,
                onChange: () => {
                  setValue('customerID', '');
                  setValue('supplierID', '');
                  setValue('bankAccountID', '');
                  setValue('bankID', '');
                  cheques.forEach((_, index) =>
                    setValue(`cheques.${index}.invoicePayments`, [])
                  );
                  clearInvoicePayments();
                },
              }
            )}
            {isBatchPayment ? (
              renderDate('voucherDate', bankT('labels.voucherDate'), true)
            ) : (
              <>
                {renderDate('receiptDate', bankT('labels.chequeDate'), true)}
                {renderDate('dueDate', bankT('labels.dueDate'), true)}
              </>
            )}
          </div>
        </div>

        <div>
          <SectionHeader title={bankT('labels.customerBankAndCurrency')} />
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Controller
              name={partyField}
              control={control}
              render={({ field }) => (
                <div>
                  <label className="mb-1 block font-medium text-gray-700 text-[15px]">
                    {partyLabel} <span className="text-red-500">*</span>
                  </label>
                  <PartySearchSelect
                    selectedOption={selectedPartyOption}
                    type={isReceipt ? 'customer' : 'supplier'}
                    value={field.value ?? ''}
                    onBlur={field.onBlur}
                    onChange={(e) => {
                      field.onChange(e.target.value);
                      clearInvoicePayments();
                      if (isReceipt) {
                        setValue('supplierID', '');
                      } else {
                        setValue('customerID', '');
                      }
                    }}
                    error={errors[partyField]?.message}
                    disabled={isViewMode || allInvoicePayments.length > 0}
                  />
                </div>
              )}
            />
            {isReceipt || isBatchPayment ? (
              <>
                {renderSelect(
                  'bankID',
                  bankT('labels.bank'),
                  isBatchPayment ? paymentBankOptions : bankOptions,
                  {
                    required: true,
                    placeholder:
                      isBatchPayment && loadingPaymentBanks
                        ? bankT('labels.loadingBanks')
                        : bankT('labels.selectBank'),
                    disabled:
                      isBatchPayment &&
                      (loadingPaymentBanks || paymentBanksError),
                    error:
                      isBatchPayment && paymentBanksError
                        ? bankT('labels.unableToLoadBanks')
                        : errors.bankID?.message,
                    onChange: () => setValue('bankAccountID', ''),
                  }
                )}
                {renderSelect(
                  'bankAccountID',
                  bankT('labels.bankAccount'),
                  bankAccountOptions,
                  {
                    required: true,
                    placeholder: bankT('labels.selectBankAccount'),
                    disabled: !watchedBankID || loadingBankAccounts,
                  }
                )}
              </>
            ) : (
              renderSelect('bankID', bankT('labels.bank'), paymentBankOptions, {
                required: true,
                placeholder: loadingPaymentBanks
                  ? bankT('labels.loadingBanks')
                  : bankT('labels.selectBank'),
                disabled: loadingPaymentBanks || paymentBanksError,
                error: paymentBanksError
                  ? bankT('labels.unableToLoadBanks')
                  : errors.bankID?.message,
                onChange: () => setValue('bankAccountID', ''),
              })
            )}
            {renderSelect(
              'currencyID',
              bankT('labels.currency'),
              currencyOptions,
              {
                required: isBatchPayment,
                disabled: allInvoicePayments.length > 0,
                placeholder: bankT('labels.selectCurrency'),
              }
            )}
            {!isBatchPayment && (
              <FormInput
                type="number"
                step="0.01"
                label={bankT('labels.exchangeRate')}
                {...register('exchangeRate')}
                error={errors.exchangeRate?.message}
                readOnly={isViewMode || invoicePayments.length > 0}
                placeholder="1"
              />
            )}
            {isBatchPayment && (
              <Controller
                name="costCenterID"
                control={control}
                render={({ field }) => (
                  <div>
                    <label className="mb-1 block text-[15px] font-medium text-gray-700">
                      {bankT('labels.costCenter')}
                    </label>
                    <CostCenterSearchSelect
                      value={field.value}
                      onChange={(event) => field.onChange(event.target.value)}
                      error={errors.costCenterID?.message}
                    />
                  </div>
                )}
              />
            )}
          </div>
        </div>

        {isBatchPayment || !invoiceSelectionContainer ? invoiceSelector : null}

        {isBatchPayment ? (
          <PaymentChequeRows
            control={control}
            register={register}
            errors={errors}
            fields={chequeFields}
            append={appendCheque}
            remove={removeCheque}
            selectedId={activeChequeId}
            onSelect={setSelectedChequeId}
          />
        ) : (
          <div>
            <SectionHeader title={bankT('labels.additionalInformation')} />
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                label={bankT('labels.beneficiaryName')}
                required
                {...register('beneficiaryName')}
                error={errors.beneficiaryName?.message}
                readOnly={isViewMode}
                placeholder={bankT('labels.enterTheBeneficiaryName')}
              />
              <FormInput
                label={bankT('labels.companyBranch')}
                {...register('branchName')}
                readOnly={isViewMode}
                placeholder={bankT('labels.enterTheBranchName')}
              />
            </div>
          </div>
        )}
      </div>
    );
  };
  const renderSettingsTab = () => (
    <div className="space-y-8">
      <div>
        <SectionHeader title={bankT('labels.chequeProperties')} />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Toggle
            label={bankT('labels.nonCashable')}
            {...register('isNonCashable')}
            disabled={isViewMode}
            className="w-full rounded-lg border border-gray-200 bg-white p-3"
          />
          <Toggle
            label={bankT('labels.bearerOnly')}
            {...register('isBearerOnly')}
            disabled={isViewMode}
            className="w-full rounded-lg border border-gray-200 bg-white p-3"
          />
          <Toggle
            label={bankT('labels.attachmentPage')}
            {...register('hasAttachmentPage')}
            disabled={isViewMode}
            className="w-full rounded-lg border border-gray-200 bg-white p-3"
          />
        </div>
      </div>

      <div>
        <SectionHeader title={bankT('labels.notes')} />
        <div className="mt-4">
          <FormInput
            as="textarea"
            label={bankT('labels.notes')}
            {...register('notes')}
            readOnly={isViewMode}
            placeholder={bankT('labels.enterChequeNotes')}
          />
        </div>
      </div>
    </div>
  );
  const renderTabContent = () => {
    if (isBatchPayment) return renderInfoTab();
    if (!isTabMode) {
      return (
        <>
          {renderInfoTab()}
          {renderSettingsTab()}
        </>
      );
    }
    switch (activeTab) {
      case 'info':
        return renderInfoTab();
      case 'settings':
        return renderSettingsTab();
      default:
        return null;
    }
  };
  return (
    <div
      className={
        isTabMode
          ? ''
          : 'p-6 bg-white rounded-xl border border-gray-200 space-y-6'
      }
    >
      {invoiceSelectionContainer && !isBatchPayment
        ? createPortal(invoiceSelector, invoiceSelectionContainer)
        : null}
      {!isTabMode && (
        <div>
          <h2 className="text-xl font-bold">
            {isViewMode
              ? bankT('labels.chequeDetails')
              : mode === 'edit'
                ? bankT('labels.editCheque')
                : bankT('labels.addCheque')}
          </h2>
          <p className="text-sm text-gray-500">
            {isViewMode
              ? bankT('labels.viewChequeInformation')
              : bankT('labels.enterChequeDetails')}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        {renderTabContent()}
        {createMutation.isError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {getChequeErrorMessage(createMutation.error)}
          </div>
        ) : null}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/cheques')}
            className="px-6 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
          >
            {bankT('labels.back')}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={
                isPending || createMutation.isPending || isResolvingInvoice
              }
              className="bg-primary hover:bg-primary/90 text-white px-6 py-2 rounded-lg disabled:opacity-50"
            >
              {isPending
                ? bankT('labels.saving')
                : mode === 'edit'
                  ? bankT('labels.saveChanges')
                  : bankT('labels.save')}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
export default ChequeForm;
