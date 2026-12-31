import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import ReconciliationDetails from '../components/reconciliation-details';
const ReconciliationDetailsPage = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const { id } = useParams();
  const navigate = useNavigate();
  return (
    <div className="space-y-4 p-6">
      <Breadcrumb
        items={[
          {
            label: bankT('labels.banks'),
          },
          {
            label: bankT('labels.bankReconciliations'),
            to: '/reconciliations',
          },
          {
            label: bankT('labels.reconciliation', {
              value1: id,
            }),
          },
        ]}
      />
      <ReconciliationDetails
        reconciliationId={id}
        onBack={() => navigate('/reconciliations')}
      />
    </div>
  );
};
export default ReconciliationDetailsPage;
