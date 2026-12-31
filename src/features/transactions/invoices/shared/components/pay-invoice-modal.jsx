import { useTransactionFormLanguage } from '../../../use-transaction-form-language.js';
import '../../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
// Invoice payment modal UI.

import { useMemo } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';

// -- UI primitives
import FormInput from '../../../../../shared/ui/input';
import DateInput from '../../../../../shared/ui/date-input';
import SearchableSelect from '../../../../../shared/ui/searchable-select';

// -- Domain logic
import {
  useBanks,
  useAllBankAccounts,
} from '../../../../banking/banks/hooks/banks.queries';
import { payInvoice } from '../api/invoices-api';
import { invoicesKeys } from '../hooks/invoices.keys';
import {
  PAYMENT_MODE_OPTIONS,
  payInvoiceSchema,
  normalizeCollection,
  buildPaymentPayload,
  buildBankOptions,
  buildBankAccountOptions,
  buildAllBankAccountOptions,
  filterBankAccounts,
} from '../utils/pay-invoice-utils';

// PayInvoiceModal
const PayInvoiceModal = ({
  invoiceId,
  remainingAmount,
  isCollection,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');

  // Cache & data fetching
  const queryClient = useQueryClient();
  const { data: banksResponse = [] } = useBanks();
  const { data: allBankAccountsRes = [] } = useAllBankAccounts();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // React Hook Form
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
    trigger: triggerTransactionValidation,
  } = useForm({
    defaultValues: {
      paymentMode: '3',
      amount: remainingAmount ?? '',
      paymentDate: today,
      dueDate: today,
      bankID: '',
      bankAccountID: '',
      checkNumber: '',
      referenceNumber: '',
    },
    resolver: zodResolver(payInvoiceSchema),
  });
  useTransactionFormLanguage(errors, triggerTransactionValidation);
  const watchedPaymentMode = useWatch({
    control,
    name: 'paymentMode',
  });
  const watchedBankID = useWatch({
    control,
    name: 'bankID',
  });

  // Mutation
  const payMutation = useMutation({
    mutationFn: (payload) =>
      payInvoice({
        id: invoiceId,
        ...payload,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: invoicesKeys.detail(invoiceId),
      });
      queryClient.invalidateQueries({
        queryKey: invoicesKeys.lists(),
      });
      onSuccess?.();
      onClose();
    },
  });

  // Derived option lists
  const banks = useMemo(
    () => normalizeCollection(banksResponse),
    [banksResponse]
  );
  const allBankAccounts = useMemo(
    () => normalizeCollection(allBankAccountsRes),
    [allBankAccountsRes]
  );
  const bankAccounts = useMemo(
    () =>
      filterBankAccounts(allBankAccounts, watchedBankID, watchedPaymentMode),
    [allBankAccounts, watchedBankID, watchedPaymentMode]
  );
  const bankOptions = buildBankOptions(banks);
  const allBankAccountOptions = buildAllBankAccountOptions(allBankAccounts);
  const bankAccountOptions = buildBankAccountOptions(bankAccounts);

  // Submit handler
  const onSubmit = (data) => {
    payMutation.mutate(buildPaymentPayload(data));
  };

  // Don't render when closed
  if (!isOpen) return null;

  // JSX
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-start shadow-xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">
            {transactionT(
              isCollection
                ? 'labels.collectInvoicePayment'
                : 'labels.payInvoice'
            )}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Common fields */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Controller
              name="paymentMode"
              control={control}
              render={({ field }) => (
                <FormInput
                  as="select"
                  label={
                    isCollection
                      ? transactionT('labels.collectionMethod')
                      : transactionT('labels.paymentMethod')
                  }
                  value={field.value ?? '3'}
                  error={errors.paymentMode?.message}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    setValue('bankID', '');
                    setValue('bankAccountID', '');
                    setValue('checkNumber', '');
                  }}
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

            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <FormInput
                  type="number"
                  label={transactionT('labels.amount')}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  error={errors.amount?.message}
                  required
                />
              )}
            />

            <Controller
              name="paymentDate"
              control={control}
              render={({ field }) => (
                <DateInput
                  label={
                    isCollection
                      ? transactionT('labels.collectionDate')
                      : transactionT('labels.paymentDate')
                  }
                  value={field.value ?? ''}
                  onChange={(event) => field.onChange(event.target.value)}
                  error={errors.paymentDate?.message}
                  required
                />
              )}
            />

            {watchedPaymentMode === '1' && (
              <Controller
                name="dueDate"
                control={control}
                render={({ field }) => (
                  <DateInput
                    label={transactionT('labels.dueDate')}
                    value={field.value ?? ''}
                    onChange={(event) => field.onChange(event.target.value)}
                    error={errors.dueDate?.message}
                    required
                  />
                )}
              />
            )}
          </div>

          {/* Check (شيك) fields */}
          {watchedPaymentMode === '1' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Controller
                name="bankID"
                control={control}
                render={({ field }) => (
                  <FormInput
                    as="select"
                    label={transactionT('labels.bank')}
                    value={field.value ?? ''}
                    onChange={(e) => {
                      field.onChange(e.target.value);
                      setValue('bankAccountID', '');
                    }}
                    error={errors.bankID?.message}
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
                name="bankAccountID"
                control={control}
                render={({ field }) => (
                  <FormInput
                    as="select"
                    label={transactionT('labels.bankAccount')}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    disabled={!watchedBankID}
                    error={errors.bankAccountID?.message}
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
                    error={errors.checkNumber?.message}
                    required
                  />
                )}
              />
            </div>
          ) : null}

          {/* Bank transfer (تحويل بنكي) fields */}
          {watchedPaymentMode === '3' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Controller
                name="bankAccountID"
                control={control}
                render={({ field }) => (
                  <SearchableSelect
                    value={field.value ?? ''}
                    onChange={(event) => field.onChange(event.target.value)}
                    options={allBankAccountOptions}
                    placeholder={transactionT('labels.selectBankAccount')}
                    label={
                      isCollection
                        ? transactionT('labels.destinationAccount')
                        : transactionT('labels.sourceAccount')
                    }
                    error={errors.bankAccountID?.message}
                    required
                  />
                )}
              />

              <Controller
                name="referenceNumber"
                control={control}
                render={({ field }) => (
                  <FormInput
                    label={transactionT('labels.transferReferenceNumber')}
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    error={errors.referenceNumber?.message}
                    required
                  />
                )}
              />
            </div>
          ) : null}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-6 py-2 text-gray-700 hover:bg-gray-50"
            >
              {transactionT('labels.cancel')}
            </button>
            <button
              type="submit"
              disabled={payMutation.isPending}
              className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2 text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {payMutation.isPending
                ? transactionT(
                    isCollection ? 'payment.collecting' : 'payment.paying'
                  )
                : transactionT(
                    isCollection ? 'labels.collection' : 'labels.payment'
                  )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default PayInvoiceModal;
