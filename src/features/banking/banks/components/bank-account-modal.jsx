import { useBankingFormLanguage } from '../../use-banking-form-language.js';
import { bankingName, bankingLabel } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useEffect, useMemo } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import FormInput from '../../../../shared/ui/input';
import Toggle from '../../../../shared/ui/toggle';
import { useBankAccountKinds } from '../hooks/banks.queries';
import { useCurrencies } from '../../../transactions/commercial-papers/hooks/commercial-papers.queries';
import {
  useCreateBankAccount,
  useUpdateBankAccount,
} from '../hooks/banks.mutations';
import {
  bankAccountSchema,
  createBankAccountSchema,
} from '../validation/bank-account.validation';
const getInitialValues = (account = {}, isEditMode) => ({
  accountNumber: account.accountNumber ?? '',
  branch: account.branch ?? '',
  iban: account.iban ?? '',
  ...(isEditMode
    ? {
        accountNameAr: account.accountNameAr ?? '',
        accountNameEn: account.accountNameEn ?? '',
      }
    : {}),
  currencyID: account.currencyID ? String(account.currencyID) : '',
  ...(isEditMode
    ? {}
    : {
        openingBalance: account.openingBalance ?? '',
        isOpeningBalanceDebit: account.isOpeningBalanceDebit ?? true,
        accountType: String(account.accountType ?? 1),
      }),
  accountKind: account.accountKind != null ? String(account.accountKind) : '',
  isActive: account.isActive ?? true,
  isDefault: account.isDefault ?? false,
});
const BankAccountModal = ({
  account,
  bankId,
  isOpen,
  isEditMode,
  onClose,
  onSaved,
}) => {
  const { t: bankT } = useBankingTranslation('banking');
  const { data: currencies = [] } = useCurrencies();
  const {
    data: accountKinds = [],
    isLoading: isLoadingKinds,
    isError: isKindsError,
  } = useBankAccountKinds(isOpen);
  const createMutation = useCreateBankAccount(bankId);
  const updateMutation = useUpdateBankAccount(bankId);
  const mutation = isEditMode ? updateMutation : createMutation;
  const formDefaults = useMemo(
    () => getInitialValues(account, isEditMode),
    [account, isEditMode]
  );
  const {
    register,
    handleSubmit,
    control,
    trigger,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({
    defaultValues: formDefaults,
    values: formDefaults,
    resolver: zodResolver(
      isEditMode ? bankAccountSchema : createBankAccountSchema
    ),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  // Same blur (unfocus) validation pattern as bank-form:
  // validate the field as soon as the user leaves it.
  useBankingFormLanguage(errors, trigger);
  const registerBlur = (name) => {
    const { onBlur: rhfOnBlur, ...rest } = register(name);
    return {
      ...rest,
      onBlur: async (e) => {
        await rhfOnBlur(e);
        trigger(name);
      },
    };
  };

  // Account number: numbers only — strip non-digits on type/paste,
  // then validate on blur.
  const {
    onChange: accountNumberOnChange,
    onBlur: accountNumberOnBlur,
    ...accountNumberRest
  } = register('accountNumber');
  const isActive = useWatch({
    control,
    name: 'isActive',
  });
  useEffect(() => {
    if (!isOpen) {
      reset();
    }
  }, [isOpen, reset]);
  const currencyOptions = currencies.map((item) => ({
    value: String(item.currencyID),
    label:
      bankingName(item, 'currencyName') ||
      item.currencyNameEn ||
      item.currencyCode,
  }));
  const onSubmit = (data) => {
    const payload = {
      accountNumber: data.accountNumber,
      branch: data.branch || '',
      iban: data.iban || '',
      bankID: Number(bankId),
      ...(isEditMode
        ? {
            accountNameAr: data.accountNameAr || '',
            accountNameEn: data.accountNameEn || '',
            accountID: account?.accountID ?? 0,
          }
        : {
            openingBalance: Number(data.openingBalance) || 0,
            isOpeningBalanceDebit: data.isOpeningBalanceDebit,
            accountType: Number(data.accountType),
          }),
      currencyID: Number(data.currencyID),
      accountKind: Number(data.accountKind),
      isActive: Boolean(data.isActive),
      isDefault: Boolean(data.isActive) && Boolean(data.isDefault),
    };
    if (isEditMode) {
      updateMutation.mutate(
        {
          id: account.bankAccountID,
          ...payload,
        },
        {
          onSuccess: onSaved,
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: onSaved,
      });
    }
  };
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-2xl w-full mx-4 p-6 text-start max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">
            {isEditMode
              ? bankT('labels.editBankAccount')
              : bankT('labels.addBankAccount')}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label={bankT('labels.accountNumber')}
              placeholder={bankT('labels.example123456789')}
              inputMode="numeric"
              {...accountNumberRest}
              onChange={(e) => {
                e.target.value = e.target.value.replace(/[^0-9]/g, '');
                accountNumberOnChange(e);
              }}
              onBlur={async (e) => {
                await accountNumberOnBlur(e);
                trigger('accountNumber');
              }}
              error={errors.accountNumber?.message}
              required
            />

            <FormInput
              label={bankT('labels.branch')}
              placeholder={bankT('labels.exampleDowntownBranch')}
              {...registerBlur('branch')}
              error={errors.branch?.message}
            />
            <Controller
              name="accountKind"
              control={control}
              render={({ field }) => (
                <FormInput
                  as="select"
                  label={bankT('labels.accountType')}
                  placeholder={
                    isLoadingKinds
                      ? bankT('labels.loadingAccountTypes')
                      : bankT('labels.selectAccountType')
                  }
                  {...field}
                  onChange={(event) => {
                    field.onChange(event.target.value);
                    trigger('accountKind');
                  }}
                  disabled={isLoadingKinds || isKindsError}
                  error={
                    isKindsError
                      ? bankT('labels.unableToLoadAccountTypes')
                      : errors.accountKind?.message
                  }
                  required
                >
                  {accountKinds.map((kind) => (
                    <option key={kind.id} value={String(kind.id)}>
                      {bankingLabel(bankingName(kind))}
                    </option>
                  ))}
                </FormInput>
              )}
            />
            <Controller
              name="currencyID"
              control={control}
              render={({ field }) => (
                <FormInput
                  as="select"
                  label={bankT('labels.currency')}
                  placeholder={bankT('labels.selectCurrency')}
                  error={errors.currencyID?.message}
                  name={field.name}
                  value={field.value}
                  onChange={(e) => {
                    field.onChange(e);
                    trigger('currencyID');
                  }}
                  onBlur={() => {
                    field.onBlur?.();
                    trigger('currencyID');
                  }}
                  required
                >
                  {currencyOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </FormInput>
              )}
            />
            <FormInput
              label="IBAN"
              placeholder={bankT('labels.exampleEg380019000500000000263180002')}
              {...registerBlur('iban')}
              error={errors.iban?.message}
            />

            {isEditMode && (
              <>
                <FormInput
                  label={bankT('labels.accountNameInArabic')}
                  placeholder={bankT('labels.exampleCurrentAccount')}
                  {...registerBlur('accountNameAr')}
                  error={bankingName(errors, 'accountName')?.message}
                />
              </>
            )}

            {!isEditMode && (
              <>
                <FormInput
                  type="number"
                  min="0"
                  step="any"
                  label={bankT('labels.openingBalance')}
                  placeholder={bankT('labels.example1000')}
                  {...registerBlur('openingBalance')}
                  error={errors.openingBalance?.message}
                />
                <Controller
                  name="isOpeningBalanceDebit"
                  control={control}
                  render={({ field }) => (
                    <fieldset>
                      <legend className="mb-1 font-medium text-gray-700 text-[15px]">
                        {bankT('labels.openingBalanceType')}
                      </legend>
                      <div className="flex gap-6 py-2">
                        {[true, false].map((isDebit) => (
                          <label
                            key={String(isDebit)}
                            className="flex items-center gap-2"
                          >
                            <input
                              type="radio"
                              name={field.name}
                              value={String(isDebit)}
                              checked={field.value === isDebit}
                              onChange={() => field.onChange(isDebit)}
                              onBlur={field.onBlur}
                            />
                            {isDebit
                              ? bankT('labels.debit')
                              : bankT('labels.credit')}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                />
              </>
            )}

            {isEditMode && (
              <FormInput
                label={bankT('labels.currentBalance')}
                value={account?.currentBalance ?? 0}
                readOnly
                dir="ltr"
                inputClass="bg-gray-50"
              />
            )}
          </div>

          <div className="flex flex-wrap gap-6">
            <Toggle label={bankT('labels.active')} {...register('isActive')} />
            <Toggle
              label={bankT('labels.default')}
              disabled={!isActive}
              {...register('isDefault')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              {bankT('labels.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="flex items-center gap-2 bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary/90 disabled:opacity-60"
            >
              {isSubmitting || mutation.isPending
                ? bankT('labels.saving')
                : isEditMode
                  ? bankT('labels.updateAccount')
                  : bankT('labels.saveAccount')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default BankAccountModal;
