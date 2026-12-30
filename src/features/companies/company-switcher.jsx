import { useTranslation } from 'react-i18next';
import { useId, useState } from 'react';
import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, X } from 'lucide-react';
import { isSuperAdmin } from '../auth/authorization';
import { useAuthProfile } from '../auth/auth-profile-context';
import { getErrorMessage, toast } from '../../shared/lib/toast';
import { getCompanies, switchCompany } from './companies.api';
import { companyLabel, switchableCompanies } from './companies.utils';
import { applyCompanySwitch } from './company-switch-session';

const CompanySwitcher = ({ currentCompany, disabled = false }) => {
  const { t, i18n } = useTranslation('navigation');
  const displayCompany = (company) =>
    companyLabel(company, i18n.resolvedLanguage, t('currentCompany'));
  const admin = isSuperAdmin(useAuthProfile());
  const token = useSelector((state) => state.auth.token);
  const client = useQueryClient();
  const navigate = useNavigate();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [selectedID, setSelectedID] = useState('');
  const pendingWrites = useIsMutating({
    predicate: (mutation) => mutation.options.meta?.companySwitch !== true,
  });
  const companies = useQuery({
    queryKey: ['companies', 'list'],
    queryFn: ({ signal }) => getCompanies(signal),
    enabled: admin && open,
  });
  const mutation = useMutation({
    meta: { companySwitch: true },
    retry: false,
    mutationFn: async ({ companyID, previousToken }) => {
      if (!admin || localStorage.getItem('token') !== previousToken)
        throw new Error(t('unauthorized'));
      return switchCompany(companyID);
    },
    onSuccess: async (result, variables) => {
      const company = await applyCompanySwitch(result, {
        previousToken: variables.previousToken,
        queryClient: client,
        navigate,
      });
      toast.success(t('switchedCompany', { company: displayCompany(company) }));
    },
  });
  if (!admin) return null;
  const choices = switchableCompanies(
    companies.data ?? [],
    currentCompany?.companyID
  );
  const selected = choices.find(
    (company) => String(company.companyID) === selectedID
  );
  const busy = mutation.isPending || pendingWrites > 0;
  const submit = (event) => {
    event.preventDefault();
    if (!selected || busy || disabled || !token) return;
    mutation.mutate({ companyID: selected.companyID, previousToken: token });
  };
  return (
    <>
      <button
        type="button"
        disabled={busy || disabled || !currentCompany || !token}
        aria-label={t('switchCompany')}
        onClick={() => {
          setOpen(true);
          setSelectedID('');
          mutation.reset();
        }}
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/20 px-2 py-0.5 text-xs text-primary hover:bg-primary/5 disabled:opacity-40"
      >
        <ArrowLeftRight size={12} aria-hidden="true" />
        {t('switch')}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          dir={i18n.dir()}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onSubmit={submit}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 text-sm text-gray-900 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 id={titleId} className="text-lg font-bold">
                {t('switchCompanyTitle')}
              </h2>
              <button
                type="button"
                aria-label={t('closeCompanySwitch')}
                disabled={mutation.isPending}
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-gray-600">
              {t('currentCompanyLabel')}{' '}
              <strong>{displayCompany(currentCompany)}</strong>
            </p>
            {companies.isPending ? (
              <p role="status">{t('loadingCompanies')}</p>
            ) : companies.isError ? (
              <p role="alert" className="text-red-700">
                {getErrorMessage(companies.error, t('companiesError'))}{' '}
                <button
                  type="button"
                  className="underline"
                  onClick={() => companies.refetch()}
                >
                  {t('common:actions.retry')}
                </button>
              </p>
            ) : (
              <label className="block font-medium">
                {t('newCompany')}
                <select
                  value={selectedID}
                  disabled={mutation.isPending}
                  onChange={(event) => setSelectedID(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2"
                >
                  <option value="">{t('chooseCompany')}</option>
                  {choices.map((company) => (
                    <option key={company.companyID} value={company.companyID}>
                      {displayCompany(company)}
                      {company.companyCode ? ` (${company.companyCode})` : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {companies.isSuccess && !choices.length && (
              <p className="text-gray-500">{t('noCompanies')}</p>
            )}
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
              {t('switchWarning')}
            </p>
            {mutation.error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
                {getErrorMessage(mutation.error, t('switchError'))}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => setOpen(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 disabled:opacity-40"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="submit"
                disabled={!selected || busy || disabled || companies.isError}
                className="rounded-lg bg-primary px-4 py-2 text-white disabled:opacity-40"
              >
                {mutation.isPending ? t('switching') : t('switchCompany')}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
export default CompanySwitcher;
