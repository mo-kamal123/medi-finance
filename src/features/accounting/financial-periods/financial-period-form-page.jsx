import { useQuery } from '@tanstack/react-query';
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import { getErrorMessage } from '../../../shared/lib/toast';
import { getFinancialPeriod } from './financial-periods.api';
import { PeriodEditor } from './financial-periods-page';

const FinancialPeriodFormPage = () => {
  const { t, i18n } = useTranslation('accounting');
  const { id } = useParams();
  const { pathname } = useLocation();
  const mode = !id ? 'new' : pathname.endsWith('/edit') ? 'edit' : 'view';
  const navigate = useNavigate();
  const permissions = useOutletContext();
  const access = permissions?.FinancialPeriods;
  const detail = useQuery({
    queryKey: ['financial-periods', 'detail', id],
    queryFn: ({ signal }) => getFinancialPeriod(id, signal),
    enabled: mode !== 'new',
  });
  const title = t(
    mode === 'new'
      ? 'labels.createFinancialPeriod'
      : mode === 'edit'
        ? 'labels.editFinancialPeriod'
        : 'labels.financialPeriodDetails'
  );
  return (
    <div className="space-y-6 p-6" dir={i18n.dir()}>
      <Breadcrumb
        items={[
          { label: t('labels.accounting') },
          { label: t('labels.financialPeriods'), to: '/financial-periods' },
          { label: title },
        ]}
      />
      {mode !== 'new' && detail.isPending ? (
        <p role="status">{t('labels.loadingPeriodDetails')}</p>
      ) : mode !== 'new' && detail.isError ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {getErrorMessage(detail.error, t('labels.unableToLoadThePeriod'))}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => detail.refetch()}
          >
            {t('labels.retry')}
          </button>
        </div>
      ) : (
        <PeriodEditor
          key={`${mode}:${id ?? 'new'}`}
          period={mode === 'new' ? undefined : detail.data}
          periodId={id}
          mode={mode}
          canCreate={access?.Create === true}
          canEdit={access?.Edit === true}
          onClose={() => navigate('/financial-periods')}
        />
      )}
    </div>
  );
};

export default FinancialPeriodFormPage;
