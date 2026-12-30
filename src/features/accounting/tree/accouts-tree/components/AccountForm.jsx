import i18n from '../../../../../app/i18n/index.js';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { accountSchema } from '../validation/accounts-validation';
import FormInput from '../../../../../shared/ui/input';
import SearchableSelect from '../../../../../shared/ui/searchable-select';
import Toggle from '../../../../../shared/ui/toggle';
import AccountSearchSelect from '../../../../transactions/entries/components/account-search-select';
const ACCOUNT_TYPES = [
  {
    value: '1',
    get label() {
      return i18n.t('accounting:labels.assets');
    },
  },
  {
    value: '2',
    get label() {
      return i18n.t('accounting:labels.liabilities');
    },
  },
  {
    value: '3',
    get label() {
      return i18n.t('accounting:labels.equity');
    },
  },
  {
    value: '4',
    get label() {
      return i18n.t('accounting:labels.revenue');
    },
  },
  {
    value: '5',
    get label() {
      return i18n.t('accounting:labels.expenses');
    },
  },
  {
    value: '6',
    get label() {
      return i18n.t('accounting:labels.costs');
    },
  },
];
const BALANCE_TYPES = {
  get 0() {
    return i18n.t('accounting:labels.debit');
  },
  get 1() {
    return i18n.t('accounting:labels.credit');
  },
};
const DEFAULT_VALUES = {
  nameAr: '',
  nameEn: '',
  parentId: '',
  accountTypeId: '',
  lockedInJournal: false,
  isActive: true,
};
const InfoCard = ({ label, value, accent = 'primary' }) => {
  useTranslation('accounting');
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p
        className={`text-xs font-medium uppercase tracking-wide text-${accent}`}
      >
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-bold text-gray-900">
        {value || '-'}
      </p>
    </div>
  );
};
const AccountForm = ({ mode = 'create', defaultValues = {}, onSubmit }) => {
  const { t } = useTranslation('accounting');
  const {
    register,
    handleSubmit,
    control,
    reset,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      ...DEFAULT_VALUES,
      ...defaultValues,
    },
  });
  useEffect(() => {
    reset({
      ...DEFAULT_VALUES,
      ...defaultValues,
    });
  }, [defaultValues, reset]);
  useEffect(() => {
    const refreshErrors = () => {
      const fields = Object.keys(errors);
      if (fields.length) void trigger(fields);
    };
    i18n.on('languageChanged', refreshErrors);
    return () => i18n.off('languageChanged', refreshErrors);
  }, [errors, trigger]);
  const lockedInJournal = useWatch({
    control,
    name: 'lockedInJournal',
  });
  const isActive = useWatch({
    control,
    name: 'isActive',
  });
  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {mode === 'update' ? (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-gray-700">
            {t('accounting:labels.accountInformation')}
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <InfoCard
              label={t('accounting:labels.accountNumber')}
              value={defaultValues.accountCode}
            />
            <InfoCard
              label={t('accounting:labels.accountLevel')}
              value={defaultValues.level}
              accent="sky-600"
            />
            <InfoCard
              label={t('accounting:labels.normalBalance')}
              value={BALANCE_TYPES[defaultValues.balanceType]}
              accent="emerald-600"
            />
            <InfoCard
              label={t('accounting:labels.status')}
              value={
                defaultValues.isActive
                  ? t('accounting:labels.active2')
                  : t('accounting:labels.disabled')
              }
              accent={defaultValues.isActive ? 'emerald-600' : 'red-600'}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-sky-100 bg-sky-50 p-4 text-sm text-sky-800">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" />
          <p>
            {t(
              'accounting:messages.theAccountNumberIsGeneratedAutomaticallyByTheSystem'
            )}
          </p>
        </div>
      )}

      {/* Names */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <FormInput
          label={t('accounting:labels.nameInArabic')}
          placeholder={t('accounting:labels.exampleNationalBank')}
          {...register('nameAr')}
          error={errors.nameAr?.message}
          required
        />
        <FormInput
          label={t('accounting:labels.nameInEnglish')}
          placeholder="Example: National Bank"
          dir="ltr"
          {...register('nameEn')}
          error={errors.nameEn?.message}
        />
      </div>

      {/* Parent + Type */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {t('accounting:labels.parentAccount')}
            <span className="ms-1 text-xs font-normal text-gray-400">
              {t('accounting:labels.optionalLeaveEmptyForARootAccount')}
            </span>
          </label>
          <Controller
            name="parentId"
            control={control}
            render={({ field }) => (
              <AccountSearchSelect
                value={field.value ?? ''}
                onChange={field.onChange}
                allowLocked
                placeholder={t('accounting:labels.searchByNameOrAccountCode')}
              />
            )}
          />
          {errors.parentId ? (
            <p className="mt-1 text-sm text-red-500">
              {errors.parentId.message}
            </p>
          ) : null}
        </div>

        <div>
          <Controller
            name="accountTypeId"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                label={t('accounting:labels.accountType')}
                required
                value={field.value ?? ''}
                onChange={field.onChange}
                placeholder={t('accounting:labels.selectAnAccountType')}
                searchPlaceholder={t(
                  'accounting:labels.searchForAnAccountType'
                )}
                options={ACCOUNT_TYPES.map((option) => ({ ...option }))}
                error={errors.accountTypeId?.message}
              />
            )}
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div
          className={`rounded-xl border p-4 transition-colors ${lockedInJournal ? 'border-amber-200 bg-amber-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
        >
          <Toggle
            {...register('lockedInJournal')}
            label={t('accounting:labels.lockedForJournalEntries')}
            role="switch"
            disabled={isSubmitting}
          />
          <p className="mt-2 text-xs text-gray-500">
            {t('accounting:messages.preventUseOfThisAccountInJournalEntries')}
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 transition-colors ${isActive ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
        >
          <Toggle
            {...register('isActive')}
            label={t('accounting:labels.activeAccount')}
            role="switch"
            disabled={isSubmitting}
          />
          <p className="mt-2 text-xs text-gray-500">
            {t('accounting:labels.onlyActiveAccountsCanBeUsed')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        {mode === 'create' && (
          <Link
            to="/accounts-tree"
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {t('accounting:labels.cancel')}
          </Link>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          <Save size={18} />
          {isSubmitting
            ? t('accounting:labels.saving')
            : mode === 'create'
              ? t('accounting:labels.createAccount')
              : t('accounting:labels.saveChanges')}
        </button>
      </div>
    </form>
  );
};
export default AccountForm;
