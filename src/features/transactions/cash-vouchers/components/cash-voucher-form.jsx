import { useTransactionFormLanguage } from '../../use-transaction-form-language.js';
import {
  transactionsT,
  transactionName,
  transactionLabel,
} from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowUpLeft, Eye, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DateInput from '../../../../shared/ui/date-input';
import FormInput from '../../../../shared/ui/input';
import { getErrorMessage, toast } from '../../../../shared/lib/toast';
import PartySearchSelect from '../../../../shared/ui/party-search-select';
import {
  useBanks,
  useBankAccounts,
  useAllBankAccounts,
} from '../../../banking/banks/hooks/banks.queries';
import useCostTree from '../../../accounting/tree/cost-tree/hooks/use-cost-tree';
import { getInvoiceForCashVoucher } from '../api/cash-vouchers.api';
import { useCashVoucherStatuses } from '../hooks/cash-vouchers.queries';
import {
  useCreateCashVoucher,
  useUpdateCashVoucher,
} from '../hooks/cash-vouchers.mutations';
import {
  buildCashVoucherPayload,
  mapCashVoucherToFormValues,
} from '../utils/mapCashVoucherValues';
import { cashVoucherSchema } from '../validation/cash-voucher.validation';
const PAYMENT_MODE_OPTIONS = [
  {
    value: '1',
    get label() {
      return transactionsT('transactions:labels.cheque');
    },
  },
  {
    value: '2',
    get label() {
      return transactionsT('transactions:labels.cash');
    },
  },
  {
    value: '3',
    get label() {
      return transactionsT('transactions:labels.bankTransfer');
    },
  },
];
const getFinalNodes = (nodes = []) => {
  let finalNodes = [];
  nodes.forEach((node) => {
    if (node.isFinal) finalNodes.push(node);
    if (node.children?.length)
      finalNodes = finalNodes.concat(getFinalNodes(node.children));
  });
  return finalNodes;
};
const normalizeCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};
const getDefaultFormValues = (defaultValues, initialPaymentMode) => {
  const mapped = mapCashVoucherToFormValues(defaultValues || {});
  return {
    isReceipt: mapped.isReceipt,
    date: mapped.date || '',
    paymentModeId: initialPaymentMode || mapped.paymentModeId || '1',
    statusId: mapped.statusId || '',
    bankId: mapped.bankId || '',
    bankAccountId: mapped.bankAccountId || '',
    checkNumber: mapped.checkNumber || '',
    receiptDate: mapped.receiptDate || '',
    dueDate: mapped.dueDate || '',
    costCenterId: mapped.costCenterId || '',
    invoiceNumber: mapped.invoiceNumber || '',
    details:
      mapped.details?.length > 0
        ? mapped.details
        : [
            {
              partyID: '',
              partyName: '',
              amount: '',
              notes: '',
            },
          ],
  };
};
const voucherTypeOptions = [
  {
    value: 'receipt',
    get label() {
      return transactionsT('transactions:labels.receiptVoucher');
    },
  },
  {
    value: 'payment',
    get label() {
      return transactionsT('transactions:labels.disbursementVoucher');
    },
  },
];
const CashVoucherForm = ({
  defaultValues,
  mode = 'create',
  initialPaymentMode,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const bankIdFromUrl = searchParams.get('bankId');
  const createMutation = useCreateCashVoucher();
  const updateMutation = useUpdateCashVoucher();
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const { data: banksResponse = [] } = useBanks();
  const { data: allBankAccountsRes = [] } = useAllBankAccounts();
  const { data: costTree = [] } = useCostTree();
  const { data: statuses = [] } = useCashVoucherStatuses();
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
    trigger: triggerTransactionValidation,
  } = useForm({
    defaultValues: getDefaultFormValues(defaultValues, initialPaymentMode),
    resolver: zodResolver(cashVoucherSchema),
  });
  useTransactionFormLanguage(errors, triggerTransactionValidation);
  const { fields } = useFieldArray({
    control,
    name: 'details',
  });
  const watchedIsReceipt = useWatch({
    control,
    name: 'isReceipt',
  });
  const watchedDetails = useWatch({
    control,
    name: 'details',
  });
  const watchedBankId = useWatch({
    control,
    name: 'bankId',
  });
  const watchedBankAccountId = useWatch({
    control,
    name: 'bankAccountId',
  });
  const watchedPaymentModeId = useWatch({
    control,
    name: 'paymentModeId',
  });
  const watchedStatusId = useWatch({
    control,
    name: 'statusId',
  });
  const watchedInvoiceNumber = useWatch({
    control,
    name: 'invoiceNumber',
  });
  const [invoicePreview, setInvoicePreview] = useState(null);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  useEffect(() => {
    if (defaultValues) {
      reset(getDefaultFormValues(defaultValues, initialPaymentMode));
    }
  }, [defaultValues, reset, initialPaymentMode]);
  const { data: bankAccountsData = [] } = useBankAccounts(
    watchedPaymentModeId === '1' || watchedPaymentModeId === '3'
      ? watchedBankId
      : ''
  );
  const bankAccounts = useMemo(
    () => normalizeCollection(bankAccountsData),
    [bankAccountsData]
  );
  const allBankAccounts = useMemo(
    () => normalizeCollection(allBankAccountsRes),
    [allBankAccountsRes]
  );
  const banks = useMemo(
    () => normalizeCollection(banksResponse),
    [banksResponse]
  );
  useEffect(() => {
    if (!bankIdFromUrl || isEditMode || isViewMode) return;
    if (!banks.length) return;
    const exists = banks.some(
      (b) => String(b.bankID) === String(bankIdFromUrl)
    );
    if (!exists) return;
    setValue('bankId', String(bankIdFromUrl));
  }, [bankIdFromUrl, banks, setValue, isEditMode, isViewMode]);
  const statusOptions = (Array.isArray(statuses) ? statuses : []).map((s) => ({
    value: String(s.id ?? s.Id ?? s.statusID ?? s.statusId),
    label: transactionLabel(transactionName(s)),
  }));
  const costCenterOptions = getFinalNodes(costTree).map((center) => ({
    value: String(center.costCenterID),
    label: `${center.costCenterCode || center.code || ''} - ${transactionName(center, 'name') || center.nameEn || ''}`,
  }));
  const bankOptions = banks.map((bank) => ({
    value: String(bank.bankID),
    label:
      transactionName(bank, 'bankName') || bank.bankNameEn || bank.bankCode,
  }));
  const bankAccountOptions = bankAccounts.map((account) => ({
    value: String(account.bankAccountID || account.id),
    label:
      account.accountNumberWithBranch ||
      account.accountNumber ||
      account.iban ||
      transactionName(account, 'accountName') ||
      account.accountNameEn ||
      String(account.bankAccountID || account.id),
  }));
  const allBankAccountOptions = allBankAccounts.map((account) => ({
    value: String(account.bankAccountID || account.id),
    label: `${account.accountNumberWithBranch || account.accountNumber || account.iban || transactionName(account, 'accountName') || account.accountNameEn || String(account.bankAccountID || account.id)} - ${transactionName(account, 'bankName') || account.bankNameEn || ''}`,
  }));
  const watchedFirstDetail = watchedDetails?.[0];
  const handleInvoiceLookup = useCallback(async () => {
    const invoiceNumber = String(watchedInvoiceNumber || '').trim();
    if (!invoiceNumber) {
      toast.error(transactionT('labels.enterTheInvoiceNumberFirst'));
      return;
    }
    setIsLoadingInvoice(true);
    try {
      const invoice = await getInvoiceForCashVoucher(invoiceNumber);
      if (!invoice || invoice.error) {
        toast.error(transactionT('labels.noInvoiceWasFoundWithThisNumber'));
        setInvoicePreview(null);
        return;
      }
      const preview = {
        invoiceId:
          invoice.invoiceId || invoice.invoiceID || invoice.id || invoiceNumber,
        invoiceNumber: invoice.invoiceNumber || invoiceNumber,
        netAmount:
          invoice.amount ??
          invoice.netAmount ??
          invoice.totalAmount ??
          invoice.totalAfterRevision ??
          0,
        name:
          invoice.name ||
          invoice.customerNameAr ||
          invoice.customerNameEn ||
          invoice.supplierNameAr ||
          invoice.supplierNameEn ||
          '',
        partyType:
          invoice.partyType ||
          (invoice.customerID || invoice.customerId
            ? 'Customer'
            : invoice.supplierID || invoice.supplierId
              ? 'Supplier'
              : ''),
        customerID: invoice.customerID ?? invoice.customerId,
        supplierID: invoice.supplierID ?? invoice.supplierId,
      };
      setInvoicePreview(preview);
      setValue(
        'details.0.partyID',
        String(preview.customerID ?? preview.supplierID ?? '')
      );
      setValue('details.0.partyName', preview.name);
      setValue('details.0.amount', String(preview.netAmount));
      setValue(
        'details.0.notes',
        transactionT('labels.paymentForInvoice', {
          value1: preview.invoiceNumber,
        })
      );
      setValue('isReceipt', preview.partyType === 'Customer');
      toast.success(transactionT('labels.invoiceDetailsLoaded'));
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          transactionT('labels.noInvoiceWasFoundWithThisNumber')
        )
      );
      setInvoicePreview(null);
    } finally {
      setIsLoadingInvoice(false);
    }
  }, [watchedInvoiceNumber, setValue, transactionT]);
  const totalAmount = useMemo(
    () =>
      (watchedDetails || []).reduce(
        (sum, detail) => sum + (Number(detail.amount) || 0),
        0
      ),
    [watchedDetails]
  );
  const selectedBank = useMemo(
    () => bankOptions.find((option) => option.value === watchedBankId),
    [bankOptions, watchedBankId]
  );
  const selectedBankAccount = useMemo(
    () =>
      bankAccounts.find(
        (account) =>
          String(account.bankAccountID || account.id) === watchedBankAccountId
      ),
    [bankAccounts, watchedBankAccountId]
  );
  const selectedStatus = useMemo(
    () => statusOptions.find((s) => s.value === watchedStatusId),
    [statusOptions, watchedStatusId]
  );
  const successPath =
    initialPaymentMode === '2' ? '/cash-transactions' : '/cash-vouchers';
  const onSubmit = (data) => {
    const payload = buildCashVoucherPayload(data);
    if (isEditMode) {
      const id = defaultValues?.voucherID || defaultValues?.id;
      updateMutation.mutate(
        {
          id,
          ...payload,
        },
        {
          onSuccess: () => navigate(successPath),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => navigate(successPath),
      });
    }
  };
  return (
    <div className="min-w-0 w-full max-w-full space-y-4 md:space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div>
            <h1 className="text-xl font-bold md:text-2xl">
              {isViewMode
                ? transactionT('labels.voucherDetails')
                : isEditMode
                  ? transactionT('labels.editVoucher')
                  : transactionT('labels.createAReceiptOrPaymentVoucher')}
            </h1>
            <p className="text-sm text-gray-600">
              {isViewMode
                ? transactionT('labels.reviewTheVoucherAndItsLinkedInvoice')
                : transactionT(
                    'labels.enterTheVoucherDetailsAndLinkAnInvoiceIfNeeded'
                  )}
            </p>
          </div>
        </div>
        <button
          onClick={() =>
            navigate(
              '/entries/' +
                (defaultValues?.journalEntryID || defaultValues?.journalEntryId)
            )
          }
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white bg-main"
        >
          {transactionT('labels.journalEntry')}
          <ArrowUpLeft size={16} />
        </button>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 md:space-y-6 md:p-6"
      >
        {/* kpis */}
        {/* {isEditMode || isViewMode ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="text-sm text-gray-500">إجمالي المبلغ</div>
              <div className="mt-2 text-2xl font-bold text-primary">
                {totalAmount.toFixed(2)}
              </div>
            </div>
            {watchedPaymentModeId === '1' || watchedPaymentModeId === '3' ? (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm text-gray-500">اسم البنك</div>
                <div className="mt-2 font-semibold text-gray-900">
                  {selectedBank?.label || '-'}
                </div>
              </div>
            ) : null}
            {watchedPaymentModeId === '1' || watchedPaymentModeId === '3' ? (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm text-gray-500">حساب البنك</div>
                <div className="mt-2 font-semibold text-gray-900">
                  {selectedBankAccount?.accountNumberWithBranch ||
                    selectedBankAccount?.accountNumber ||
                    '-'}
                </div>
              </div>
            ) : null}
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="text-sm text-gray-500">حالة السند</div>
              <div className="mt-2 font-semibold text-gray-900">
                {selectedStatus?.label || '-'}
              </div>
            </div>
          </div>
         ) : null} */}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
          <div className="mt-1">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {transactionT('labels.invoiceNumber')}
            </label>
            <div className="relative">
              <Controller
                name="invoiceNumber"
                control={control}
                render={({ field }) => (
                  <input
                    type="text"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleInvoiceLookup();
                      }
                    }}
                    readOnly={isViewMode}
                    placeholder={transactionT('labels.enterTheInvoiceNumber')}
                    className="w-full rounded-lg border border-gray-200 py-2 pe-10 ps-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-gray-50"
                  />
                )}
              />
              {!isViewMode ? (
                <button
                  type="button"
                  onClick={handleInvoiceLookup}
                  disabled={isLoadingInvoice}
                  className="absolute end-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md bg-main text-white disabled:opacity-50"
                >
                  <Search size={16} />
                </button>
              ) : null}
            </div>
          </div>
          <Controller
            name="isReceipt"
            control={control}
            render={({ field }) => (
              <FormInput
                as="select"
                label={transactionT('labels.voucherType')}
                value={field.value ? 'receipt' : 'payment'}
                onChange={(event) =>
                  field.onChange(event.target.value === 'receipt')
                }
                disabled={isViewMode}
                required
              >
                {voucherTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </FormInput>
            )}
          />

          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DateInput
                label={transactionT('labels.voucherDate')}
                value={field.value ?? ''}
                onChange={(event) => field.onChange(event)}
                error={errors.date?.message}
                required
                readOnly={isViewMode}
              />
            )}
          />

          <Controller
            name="paymentModeId"
            control={control}
            render={({ field }) => (
              <FormInput
                as="select"
                label={transactionT('labels.paymentMethod')}
                value={field.value ?? '1'}
                onChange={(event) => {
                  field.onChange(event.target.value);
                  setValue('bankId', '');
                  setValue('bankAccountId', '');
                  setValue('checkNumber', '');
                  setValue('receiptDate', '');
                  setValue('dueDate', '');
                  setValue('costCenterId', '');
                }}
                disabled={isViewMode}
                required
              >
                {PAYMENT_MODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </FormInput>
            )}
          />

          {isEditMode || isViewMode ? (
            <Controller
              name="statusId"
              control={control}
              render={({ field }) => (
                <FormInput
                  as="select"
                  label={transactionT('labels.voucherStatus')}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  disabled={isViewMode}
                >
                  <option value="">
                    {transactionT('labels.selectStatus')}
                  </option>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </FormInput>
              )}
            />
          ) : null}

          {watchedPaymentModeId === '1' ? (
            <>
              <Controller
                name="bankId"
                control={control}
                render={({ field }) => (
                  <FormInput
                    as="select"
                    label={transactionT('labels.bank')}
                    value={field.value ?? ''}
                    onChange={(event) => {
                      field.onChange(event.target.value);
                      setValue('bankAccountId', '');
                    }}
                    disabled={isViewMode}
                    error={errors.bankId?.message}
                    required
                  >
                    <option value="">
                      {transactionT('labels.selectBank')}
                    </option>
                    {bankOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </FormInput>
                )}
              />
              <Controller
                name="bankAccountId"
                control={control}
                render={({ field }) => (
                  <FormInput
                    as="select"
                    label={transactionT('labels.bankAccount')}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    disabled={isViewMode || !watchedBankId}
                    error={errors.bankAccountId?.message}
                    required
                  >
                    <option value="">
                      {transactionT('labels.selectBankAccount')}
                    </option>
                    {bankAccountOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </FormInput>
                )}
              />
              <Controller
                name="checkNumber"
                control={control}
                render={({ field }) => (
                  <FormInput
                    label={transactionT('labels.chequeNumber')}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    readOnly={isViewMode}
                    error={errors.checkNumber?.message}
                    required
                  />
                )}
              />
              <Controller
                name="receiptDate"
                control={control}
                render={({ field }) => (
                  <DateInput
                    label={transactionT('labels.receiptDate')}
                    value={field.value ?? ''}
                    onChange={(event) => field.onChange(event)}
                    error={errors.receiptDate?.message}
                    readOnly={isViewMode}
                  />
                )}
              />
              <Controller
                name="dueDate"
                control={control}
                render={({ field }) => (
                  <DateInput
                    label={transactionT('labels.dueDate')}
                    value={field.value ?? ''}
                    onChange={(event) => field.onChange(event)}
                    error={errors.dueDate?.message}
                    readOnly={isViewMode}
                  />
                )}
              />
            </>
          ) : null}

          {watchedPaymentModeId === '2' ? (
            <Controller
              name="costCenterId"
              control={control}
              render={({ field }) => (
                <FormInput
                  as="select"
                  label={transactionT('labels.costCenter')}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  disabled={isViewMode}
                  error={errors.costCenterId?.message}
                  required
                >
                  <option value="">
                    {transactionT('labels.selectCostCenter')}
                  </option>
                  {costCenterOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </FormInput>
              )}
            />
          ) : null}

          {watchedPaymentModeId === '3' ? (
            <>
              <Controller
                name="bankId"
                control={control}
                render={({ field }) => (
                  <FormInput
                    as="select"
                    label={transactionT('labels.bank')}
                    value={field.value ?? ''}
                    onChange={(event) => {
                      field.onChange(event.target.value);
                      setValue('bankAccountId', '');
                    }}
                    disabled={isViewMode}
                    error={errors.bankId?.message}
                    required
                  >
                    <option value="">
                      {transactionT('labels.selectBank')}
                    </option>
                    {bankOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </FormInput>
                )}
              />
              <Controller
                name="bankAccountId"
                control={control}
                render={({ field }) => (
                  <FormInput
                    as="select"
                    label={transactionT('labels.bankAccount')}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    disabled={isViewMode || !watchedBankId}
                    error={errors.bankAccountId?.message}
                    required
                  >
                    <option value="">
                      {transactionT('labels.selectBankAccount')}
                    </option>
                    {bankAccountOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </FormInput>
                )}
              />
            </>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              {transactionT('labels.voucherDetails')}
            </h2>
          </div>

          {errors.details &&
          !Array.isArray(errors.details) &&
          errors.details.message ? (
            <p className="text-sm text-red-500">{errors.details.message}</p>
          ) : null}

          <div className="hidden w-full max-w-full overflow-x-auto lg:block">
            <table className="w-full min-w-full overflow-hidden rounded-lg border border-gray-200 text-sm">
              <thead className="bg-primary/90 text-white">
                <tr>
                  <th className="p-3 text-start">
                    {watchedIsReceipt !== false
                      ? transactionT('labels.customer')
                      : transactionT('labels.supplier')}
                  </th>
                  <th className="p-3 text-start">
                    {transactionT('labels.amount')}
                  </th>
                  <th className="p-3 text-start">
                    {transactionT('labels.notes')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {fields.map((field, index) => {
                  const detailErrors = errors?.details?.[index] || {};
                  return (
                    <tr
                      key={field.id}
                      className="align-top border border-gray-200"
                    >
                      <td className="min-w-55 p-2">
                        <Controller
                          name={`details.${index}.partyID`}
                          control={control}
                          render={({ field: partyField }) => (
                            <PartySearchSelect
                              type={
                                watchedIsReceipt !== false
                                  ? 'customer'
                                  : 'supplier'
                              }
                              value={partyField.value ?? ''}
                              onChange={(event) => {
                                partyField.onChange(event.target.value);
                                setValue(
                                  `details.${index}.partyName`,
                                  event.target.entityName || ''
                                );
                              }}
                              disabled={isViewMode}
                              error={detailErrors?.partyID?.message}
                            />
                          )}
                        />
                      </td>
                      <td className="min-w-35 p-2">
                        <Controller
                          name={`details.${index}.amount`}
                          control={control}
                          render={({ field: amountField }) => (
                            <input
                              type="number"
                              value={amountField.value ?? ''}
                              onChange={amountField.onChange}
                              readOnly={isViewMode}
                              className={`w-full rounded-lg border px-3 py-2 ${detailErrors?.amount?.message ? 'border-red-400' : 'border-gray-200'}`}
                            />
                          )}
                        />
                        {detailErrors?.amount?.message ? (
                          <p className="mt-1 text-xs text-red-500">
                            {detailErrors.amount.message}
                          </p>
                        ) : null}
                      </td>
                      <td className="min-w-65 p-2">
                        <Controller
                          name={`details.${index}.notes`}
                          control={control}
                          render={({ field: notesField }) => (
                            <input
                              type="text"
                              value={notesField.value ?? ''}
                              onChange={notesField.onChange}
                              readOnly={isViewMode}
                              className="w-full rounded-lg border border-gray-200 px-3 py-2"
                            />
                          )}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 lg:hidden">
            {fields.map((field, index) => {
              const detailErrors = errors?.details?.[index] || {};
              return (
                <div
                  key={field.id}
                  className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="flex items-center justify-center">
                    <span className="text-sm font-semibold text-gray-700">
                      {transactionT('labels.row111', {
                        value1: index + 1,
                      })}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Controller
                      name={`details.${index}.partyID`}
                      control={control}
                      render={({ field: partyField }) => (
                        <PartySearchSelect
                          type={
                            watchedIsReceipt !== false ? 'customer' : 'supplier'
                          }
                          value={partyField.value ?? ''}
                          onChange={(event) => {
                            partyField.onChange(event.target.value);
                            setValue(
                              `details.${index}.partyName`,
                              event.target.entityName || ''
                            );
                          }}
                          disabled={isViewMode}
                          error={detailErrors?.partyID?.message}
                        />
                      )}
                    />
                    <Controller
                      name={`details.${index}.amount`}
                      control={control}
                      render={({ field: amountField }) => (
                        <FormInput
                          type="number"
                          label={transactionT('labels.amount')}
                          value={amountField.value ?? ''}
                          onChange={amountField.onChange}
                          readOnly={isViewMode}
                          error={detailErrors?.amount?.message}
                          required
                        />
                      )}
                    />
                    <Controller
                      name={`details.${index}.notes`}
                      control={control}
                      render={({ field: notesField }) => (
                        <FormInput
                          label={transactionT('labels.notes')}
                          value={notesField.value ?? ''}
                          onChange={notesField.onChange}
                          readOnly={isViewMode}
                        />
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {invoicePreview ? (
          <div className="rounded-xl border border-sky-100 bg-sky-50 p-4">
            <div className="mb-3 flex items-center gap-2 text-sky-800">
              <Eye size={16} />
              <h3 className="font-semibold">
                {transactionT('labels.linkedInvoiceDetails')}
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              <div className="rounded-lg bg-white p-3">
                <div className="text-xs text-gray-500">
                  {transactionT('labels.invoiceNumber')}
                </div>
                <div className="font-medium text-gray-900">
                  {invoicePreview.invoiceNumber || '-'}
                </div>
              </div>
              <div className="rounded-lg bg-white p-3">
                <div className="text-xs text-gray-500">
                  {transactionT('labels.partyName')}
                </div>
                <div className="font-medium text-gray-900">
                  {invoicePreview.name || '-'}
                </div>
              </div>
              <div className="rounded-lg bg-white p-3">
                <div className="text-xs text-gray-500">
                  {transactionT('labels.partyType')}
                </div>
                <div className="font-medium text-gray-900">
                  {invoicePreview.partyType === 'Customer'
                    ? transactionT('labels.customer115')
                    : invoicePreview.partyType === 'Supplier'
                      ? transactionT('labels.supplier116')
                      : '-'}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/cash-vouchers')}
            className="rounded-lg border border-gray-300 px-6 py-2 text-gray-700"
          >
            {transactionT('labels.back')}
          </button>
          {!isViewMode ? (
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="rounded-lg bg-primary px-6 py-2 text-white disabled:opacity-50"
            >
              {isEditMode
                ? transactionT('labels.updateVoucher')
                : transactionT('labels.saveVoucher')}
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
};
export default CashVoucherForm;
