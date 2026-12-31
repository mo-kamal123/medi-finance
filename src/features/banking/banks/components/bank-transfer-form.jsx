import { useBankingFormLanguage } from '../../use-banking-form-language.js';
import { bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import FormInput from '../../../../shared/ui/input';
import DateInput from '../../../../shared/ui/date-input';
import NormalSelect from '../../../../shared/ui/NormalSelect';
import PartySearchSelect from '../../../../shared/ui/party-search-select';
import TransferConfirmModal from './transfer-confirm-modal';
import { transferSchema } from '../validation/bank-transfer.validation';
import { useBankAccounts, useBanks } from '../hooks/banks.queries';
import { useCreateBankTransfer } from '../hooks/banks.mutations';
const normalizeCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};
const getToday = () => {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
};
const BankTransferForm = ({ bankId, onSuccess, onConfirmStageChange }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [, setTransferType] = useState('internal');
  const [partyType, setPartyType] = useState('customer');
  const [partyName, setPartyName] = useState('');
  const [toBankID, setToBankID] = useState('');
  const [confirmPayload, setConfirmPayload] = useState(null);
  const { mutate: createTransfer, isPending } = useCreateBankTransfer();
  const { data: banks = [] } = useBanks({
    pageSize: 100,
  });
  const { data: fromAccountsResponse, isLoading: loadingFromAccounts } =
    useBankAccounts(bankId);
  const { data: toAccountsResponse, isLoading: loadingToAccounts } =
    useBankAccounts(toBankID);
  const fromAccounts = useMemo(
    () => normalizeCollection(fromAccountsResponse),
    [fromAccountsResponse]
  );
  const toAccounts = useMemo(
    () => normalizeCollection(toAccountsResponse),
    [toAccountsResponse]
  );
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
    trigger: triggerBankingValidation,
  } = useForm({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      transferType: 'internal',
      transferDate: getToday(),
      fromAccountID: '',
      toBankID: '',
      toAccountID: '',
      partyType: 'customer',
      partyID: '',
      amount: '',
      notes: '',
    },
  });
  useBankingFormLanguage(errors, triggerBankingValidation);
  const watchedTransferType = watch('transferType');
  const bankOptions = banks.map((b) => ({
    value: String(b.bankID),
    label: bankingName(b, 'bankName') || b.bankNameEn || '',
  }));
  const fromAccountOptions = useMemo(
    () =>
      fromAccounts.map((a) => ({
        value: String(a.bankAccountID),
        label: a.accountNumberWithBranch || a.accountNumber || '',
      })),
    [fromAccounts]
  );
  const toAccountOptions = useMemo(
    () =>
      toAccounts.map((a) => ({
        value: String(a.bankAccountID),
        label: a.accountNumberWithBranch || a.accountNumber || '',
      })),
    [toAccounts]
  );
  const transferTypeOptions = [
    {
      value: 'internal',
      label: bankT('labels.internalTransfer'),
    },
    {
      value: 'external',
      label: bankT('labels.externalTransfer'),
    },
  ];
  const partyTypeOptions = [
    {
      value: 'customer',
      label: bankT('labels.customer'),
    },
    {
      value: 'supplier',
      label: bankT('labels.supplier'),
    },
  ];
  const handleFormSubmit = (data) => {
    const payload = {
      frombankId: String(bankId),
      transferType: data.transferType,
      transferDate: `${data.transferDate}T00:00:00`,
      FromBankAccountID: Number(data.fromAccountID),
      amount: Number(data.amount),
      notes: data.notes || '',
    };
    if (data.transferType === 'internal') {
      payload.tobankId = String(data.toBankID);
      payload.ToBankAccountID = Number(data.toAccountID);
    } else {
      payload.partyType = data.partyType;
      payload.partyID = Number(data.partyID);
    }
    setConfirmPayload(payload);
    onConfirmStageChange?.(true);
  };
  const handleCancelConfirm = () => {
    setConfirmPayload(null);
    onConfirmStageChange?.(false);
  };
  const handleConfirm = () => {
    if (!confirmPayload) return;
    createTransfer(confirmPayload, {
      onSuccess: (data) => {
        const transferId = data?.bankTransferID ?? data?.id;
        reset();
        setTransferType('internal');
        setPartyType('customer');
        setPartyName('');
        setToBankID('');
        setConfirmPayload(null);
        onConfirmStageChange?.(false);
        if (onSuccess) {
          onSuccess(transferId);
        } else if (transferId) {
          navigate(`/banks/${bankId}/transfers?open=${transferId}`);
        }
      },
    });
  };
  const fromBankName = (() => {
    const bank = banks.find((b) => String(b.bankID) === String(bankId));
    return bankingName(bank, 'bankName');
  })();
  const getAccountDisplay = (acc) => {
    if (!acc) return '';
    return (
      acc.accountNumberWithBranch ||
      [bankingName(acc, 'accountName'), acc.accountNumber]
        .filter(Boolean)
        .join(' - ') ||
      bankT('labels.account', {
        value1: acc.bankAccountID,
      })
    );
  };
  const fromInfo = (() => {
    const acc = fromAccounts.find(
      (a) =>
        confirmPayload &&
        String(a.bankAccountID) === String(confirmPayload.FromBankAccountID)
    );
    return {
      account:
        getAccountDisplay(acc) ||
        (confirmPayload
          ? bankT('labels.account', {
              value1: confirmPayload.FromBankAccountID,
            })
          : ''),
      bank: fromBankName,
    };
  })();
  const toInfo = (() => {
    if (!confirmPayload)
      return {
        account: '',
        bank: '',
      };
    if (confirmPayload.transferType === 'internal') {
      const acc = toAccounts.find(
        (a) =>
          String(a.bankAccountID) === String(confirmPayload.ToBankAccountID)
      );
      const bank = banks.find(
        (b) => String(b.bankID) === String(confirmPayload.tobankId)
      );
      return {
        account:
          getAccountDisplay(acc) ||
          bankT('labels.account', {
            value1: confirmPayload.ToBankAccountID,
          }),
        bank: bankingName(bank, 'bankName'),
      };
    }
    return {
      account: partyName || '-',
      bank:
        confirmPayload.partyType === 'customer'
          ? bankT('labels.customer')
          : bankT('labels.supplier'),
    };
  })();
  return (
    <>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Controller
            name="transferDate"
            control={control}
            render={({ field }) => (
              <DateInput
                label={bankT('labels.transferDate')}
                {...field}
                error={errors.transferDate?.message}
                required
              />
            )}
          />
          <Controller
            name="transferType"
            control={control}
            render={({ field }) => (
              <NormalSelect
                label={bankT('labels.transferType')}
                value={field.value}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  setTransferType(e.target.value);
                }}
                error={errors.transferType?.message}
                required
                options={transferTypeOptions}
              />
            )}
          />

          <Controller
            name="fromAccountID"
            control={control}
            render={({ field }) => (
              <NormalSelect
                label={bankT('labels.sourceAccount')}
                value={field.value}
                onChange={field.onChange}
                error={errors.fromAccountID?.message}
                required
                options={fromAccountOptions}
                disabled={loadingFromAccounts}
                placeholder={bankT('labels.selectSourceAccount')}
              />
            )}
          />

          {watchedTransferType === 'internal' && (
            <Controller
              name="toBankID"
              control={control}
              render={({ field }) => (
                <NormalSelect
                  label={bankT('labels.destinationBank')}
                  value={field.value}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    setToBankID(e.target.value);
                  }}
                  error={errors.toBankID?.message}
                  required
                  options={bankOptions}
                  placeholder={bankT('labels.selectBank')}
                />
              )}
            />
          )}

          {watchedTransferType === 'internal' && (
            <Controller
              name="toAccountID"
              control={control}
              render={({ field }) => (
                <NormalSelect
                  label={bankT('labels.destinationAccount')}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.toAccountID?.message}
                  required
                  options={toAccountOptions}
                  disabled={!toBankID || loadingToAccounts}
                  placeholder={bankT('labels.selectDestinationAccount')}
                />
              )}
            />
          )}

          {watchedTransferType === 'external' && (
            <Controller
              name="partyType"
              control={control}
              render={({ field }) => (
                <NormalSelect
                  label={bankT('labels.partyType')}
                  value={field.value}
                  onChange={(e) => {
                    field.onChange(e.target.value);
                    setPartyType(e.target.value);
                    setPartyName('');
                  }}
                  error={errors.partyType?.message}
                  required
                  options={partyTypeOptions}
                />
              )}
            />
          )}

          {watchedTransferType === 'external' && (
            <div>
              <label className="mb-1 block font-medium text-gray-700 text-[15px]">
                {partyType === 'customer'
                  ? bankT('labels.customer')
                  : bankT('labels.supplier')}{' '}
                <span className="text-red-500 ms-1">*</span>
              </label>
              <Controller
                name="partyID"
                control={control}
                render={({ field }) => (
                  <PartySearchSelect
                    type={partyType}
                    value={field.value ?? ''}
                    onChange={(e) => {
                      field.onChange(e.target.value);
                      setPartyName(e.target.entityName || '');
                    }}
                    error={errors.partyID?.message}
                  />
                )}
              />
            </div>
          )}

          <Controller
            name="amount"
            control={control}
            render={({ field }) => (
              <FormInput
                type="number"
                label={bankT('labels.amount')}
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                onBlur={field.onBlur}
                error={errors.amount?.message}
                required
              />
            )}
          />
        </div>

        <Controller
          name="notes"
          control={control}
          render={({ field }) => (
            <FormInput
              as="textarea"
              label={bankT('labels.notes')}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder={bankT('labels.enterTransferNotes')}
            />
          )}
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-xl bg-primary px-8 py-2 text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isPending
              ? bankT('labels.processing')
              : bankT('labels.executeTransfer')}
          </button>
        </div>
      </form>

      <TransferConfirmModal
        open={Boolean(confirmPayload)}
        isInternal={confirmPayload?.transferType === 'internal'}
        fromAccount={fromInfo.account}
        fromBank={fromInfo.bank}
        toAccount={toInfo.account}
        toBank={toInfo.bank}
        amount={confirmPayload?.amount ?? 0}
        transferDate={confirmPayload?.transferDate}
        notes={confirmPayload?.notes}
        onConfirm={handleConfirm}
        onClose={handleCancelConfirm}
        isPending={isPending}
      />
    </>
  );
};
export default BankTransferForm;
