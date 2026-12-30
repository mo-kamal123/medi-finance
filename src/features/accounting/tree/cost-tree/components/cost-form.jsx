import { accountingName } from '../../../accounting-i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import FormInput from '../../../../../shared/ui/input';
import SearchableSelect from '../../../../../shared/ui/searchable-select';
import Toggle from '../../../../../shared/ui/toggle';
import { costSchema } from '../validation/cost-validation';
const CostCenterForm = ({
  mode = 'create',
  defaultValues = {},
  parentCenters = [],
  onSubmit,
  isPending = false,
}) => {
  const { t, i18n } = useTranslation('accounting');
  const {
    register,
    control,
    handleSubmit,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(costSchema),
    defaultValues: {
      ccCode: '',
      nameAr: '',
      nameEn: '',
      user: '',
      parentID: 0,
      isActive: true,
      isFinal: false,
      ...defaultValues,
    },
  });
  useEffect(() => {
    const refreshErrors = () => {
      const fields = Object.keys(errors);
      if (fields.length) void trigger(fields);
    };
    i18n.on('languageChanged', refreshErrors);
    return () => i18n.off('languageChanged', refreshErrors);
  }, [errors, trigger, i18n]);
  const isActive = useWatch({
    control,
    name: 'isActive',
  });
  const isFinal = useWatch({
    control,
    name: 'isFinal',
  });
  const saving = isSubmitting || isPending;
  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <fieldset disabled={saving} className="min-w-0 space-y-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <FormInput
            label={t('accounting:labels.costCenterCode')}
            placeholder={t('accounting:labels.enterTheCostCenterCode')}
            {...register('ccCode')}
            error={errors.ccCode?.message}
            disabled={mode === 'update'}
            required
          />
          <Controller
            name="parentID"
            control={control}
            render={({ field }) => (
              <SearchableSelect
                {...field}
                value={String(field.value ?? '')}
                label={t('accounting:labels.parentCostCenter')}
                placeholder={t('accounting:labels.noParentCostCenter')}
                searchPlaceholder={t(
                  'accounting:labels.searchByCenterNameOrCode'
                )}
                disabled={saving}
                error={errors.parentID?.message}
                options={[
                  {
                    value: '0',
                    label: t('accounting:labels.noParentCostCenter'),
                  },
                  ...parentCenters.map((center) => ({
                    value: String(center.costCenterID),
                    label: `${center.ccCode} - ${accountingName(center)}`,
                  })),
                ]}
              />
            )}
          />
          <FormInput
            label={t('accounting:labels.nameInArabic')}
            placeholder={t('accounting:labels.enterTheCostCenterNameInArabic')}
            {...register('nameAr')}
            error={errors.nameAr?.message}
            required
          />
          <FormInput
            label={t('accounting:labels.nameInEnglish')}
            placeholder="Enter the cost center name"
            dir="ltr"
            {...register('nameEn')}
            error={errors.nameEn?.message}
            required
          />
          <FormInput
            label={t('accounting:labels.user')}
            placeholder={t('accounting:labels.enterTheUsername')}
            {...register('user')}
            error={errors.user?.message}
            required
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            className={`rounded-xl border p-4 transition-colors ${isFinal ? 'border-primary/20 bg-primary/5' : 'border-gray-200 bg-white hover:border-gray-300'}`}
          >
            <Toggle
              {...register('isFinal')}
              label={t('accounting:labels.postingCostCenter')}
              role="switch"
              disabled={saving}
            />
          </div>
          <div
            className={`rounded-xl border p-4 transition-colors ${isActive ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
          >
            <Toggle
              {...register('isActive')}
              label={t('accounting:labels.activeCostCenter')}
              role="switch"
              disabled={saving}
            />
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Link
            to="/cost-tree"
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            {t('accounting:labels.cancel')}
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
          >
            <Save size={18} />
            {saving
              ? t('accounting:labels.saving')
              : mode === 'create'
                ? t('accounting:labels.createCostCenter')
                : t('accounting:labels.saveChanges')}
          </button>
        </div>
      </fieldset>
    </form>
  );
};
export default CostCenterForm;
