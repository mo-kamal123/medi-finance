import { useSearchParams } from 'react-router-dom';
import ReportPage from '../../../general-accounts/report-page';
import { generalAccountReports } from '../../../general-accounts/report-catalog';
import GeneralLedgerFilter from '../components/general-ledger-filter';
import { useGeneralLedgerExport } from '../hooks/use-general-ledger-export';

const report = generalAccountReports.find(
  (item) => item.id === 'general-ledger'
);

const GeneralLedgerPage = () => {
  const [searchParams] = useSearchParams();
  const { handleExport, isExporting } = useGeneralLedgerExport();
  return (
    <ReportPage
      key={searchParams.toString()}
      report={report}
      FiltersComponent={GeneralLedgerFilter}
      onExport={handleExport}
      isExporting={isExporting}
    />
  );
};

export default GeneralLedgerPage;
