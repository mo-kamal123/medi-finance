import {
  userManagementDir,
  userManagementName,
  userManagementMessage,
} from '../user-management-i18n.js';
import { useTranslation as useUserManagementTranslation } from 'react-i18next';
import { useUserManagementFormLanguage } from '../use-user-management-form-language.js';
import { getErrorMessage } from '../../../shared/lib/toast';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import FormInput from '../../../shared/ui/input';
import SearchableSelect from '../../../shared/ui/searchable-select';
import Toggle from '../../../shared/ui/toggle';
import { createUserSchema } from '../validation/create-user.validation';
const UserForm = ({
  roles,
  user,
  onSave,
  allowCompanySelection = false,
  companies = [],
  companiesLoading = false,
}) => {
  const { t: managementT } = useUserManagementTranslation('userManagement');
  const editing = Boolean(user);
  const {
    control,
    register,
    handleSubmit,
    setError,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(
      createUserSchema(roles, user, {
        allowCompanySelection,
        companies,
      })
    ),
    mode: 'onTouched',
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      mobileNumber: user?.mobileNumber ?? '',
      roleId: String(user?.roleId ?? ''),
      isActive: user?.isActive ?? true,
      password: '',
      confirmPassword: '',
      companyID: '',
    },
  });
  useUserManagementFormLanguage(errors, trigger);
  const submit = async (values) => {
    const { firstName, lastName, mobileNumber, roleId, password, isActive } =
      values;
    try {
      await onSave({
        roleId,
        firstName,
        lastName,
        mobileNumber,
        ...(editing
          ? {
              isActive,
            }
          : {
              password,
            }),
        ...(!editing && allowCompanySelection && values.companyID != null
          ? {
              companyID: values.companyID,
            }
          : {}),
      });
    } catch (error) {
      setError('root', {
        message: getErrorMessage(
          error,
          managementT('labels.unableToSaveTheUserCheckTheDetailsAndTry')
        ),
      });
    }
  };
  const input = (name, label, props) => (
    <FormInput
      {...register(name)}
      id={`user-${name}`}
      label={label}
      aria-invalid={Boolean(errors[name])}
      aria-describedby={errors[name] ? `user-${name}-error` : undefined}
      error={
        errors[name] && (
          <span id={`user-${name}-error`}>{errors[name].message}</span>
        )
      }
      {...props}
    />
  );
  return (
    <form
      dir={userManagementDir()}
      noValidate
      onSubmit={handleSubmit(submit)}
      className="rounded-xl border border-gray-200 bg-white p-6"
    >
      <fieldset disabled={isSubmitting} className="min-w-0 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {managementT('labels.basicInformation')}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {editing
              ? managementT('labels.editTheUserDetailsAndAssignedRole')
              : managementT('labels.enterTheNewUserDetailsAndSelectARole')}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {input('firstName', managementT('labels.firstName'), {
            required: true,
            autoComplete: 'given-name',
            placeholder: managementT('labels.enterTheFirstName'),
          })}
          {input('lastName', managementT('labels.lastName'), {
            autoComplete: 'family-name',
            placeholder: managementT('labels.enterTheLastName'),
          })}
          {input('mobileNumber', managementT('labels.phoneNumber'), {
            required: true,
            type: 'tel',
            autoComplete: 'tel',
            dir: 'ltr',
            placeholder: '01000xxxxx',
          })}
          <Controller
            name="roleId"
            control={control}
            render={({ field, fieldState }) => (
              <SearchableSelect
                {...field}
                label={managementT('labels.role')}
                placeholder={managementT('labels.selectRole')}
                options={roles.map((role) => ({
                  value: String(role.id),
                  label: role.name,
                }))}
                error={fieldState.error?.message}
                disabled={isSubmitting || !roles.length}
                required
              />
            )}
          />
          {!editing && allowCompanySelection && (
            <Controller
              name="companyID"
              control={control}
              render={({ field, fieldState }) => (
                <SearchableSelect
                  {...field}
                  label={managementT('labels.company')}
                  placeholder={managementT('labels.currentUserSCompany')}
                  options={[
                    {
                      value: '',
                      label: managementT('labels.currentUserSCompany'),
                    },
                    ...companies
                      .filter((company) => company.isActive === true)
                      .map((company) => ({
                        value: String(company.companyID),
                        label: `${userManagementName(company)} (${company.companyCode})`,
                      })),
                  ]}
                  error={fieldState.error?.message}
                  disabled={isSubmitting || companiesLoading}
                />
              )}
            />
          )}
          {!editing && (
            <>
              {input('password', managementT('labels.password'), {
                required: true,
                type: 'password',
                autoComplete: 'new-password',
                dir: 'ltr',
                placeholder: managementT('labels.atLeast8Characters'),
                passwordToggle: true,
              })}
              {input('confirmPassword', managementT('labels.confirmPassword'), {
                required: true,
                type: 'password',
                autoComplete: 'new-password',
                dir: 'ltr',
                placeholder: managementT('labels.enterThePasswordAgain'),
                passwordToggle: true,
              })}
            </>
          )}
        </div>
        {editing && (
          <Toggle
            {...register('isActive')}
            label={managementT('labels.accountIsActive')}
            role="switch"
            disabled={isSubmitting}
          />
        )}
        {!roles.length && (
          <p role="status" className="text-gray-600">
            {managementT('labels.noRolesAreAvailable')}
          </p>
        )}
        {errors.root && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
            {userManagementMessage(errors.root.message)}
          </p>
        )}
        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button
            type="submit"
            disabled={isSubmitting || !roles.length}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            <Save size={16} aria-hidden="true" />
            {isSubmitting
              ? managementT('labels.saving')
              : editing
                ? managementT('labels.saveChanges')
                : managementT('labels.addUser')}
          </button>
          <Link
            to="/users"
            className="flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            {managementT('labels.cancel')}
            <ArrowLeft
              className="rtl:rotate-180"
              size={16}
              aria-hidden="true"
            />
          </Link>
        </div>
      </fieldset>
    </form>
  );
};
export default UserForm;
