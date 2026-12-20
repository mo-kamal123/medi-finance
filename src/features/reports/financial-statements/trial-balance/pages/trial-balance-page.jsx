import { useSearchParams } from 'react-router-dom';
import ReportPage from '../../../general-accounts/report-page';
import { generalAccountReports } from '../../../general-accounts/report-catalog';
import { useTrialBalanceExport } from '../hooks/use-trial-balance-export';

const report = generalAccountReports.find(
  (item) => item.id === 'trial-balance'
);

const TrialBalancePage = () => {
  const [searchParams] = useSearchParams();
  const { handleExport, isExporting } = useTrialBalanceExport();
  return (
    <ReportPage
      key={searchParams.toString()}
      report={report}
      onExport={handleExport}
      isExporting={isExporting}
    />
  );
};

export default TrialBalancePage;
