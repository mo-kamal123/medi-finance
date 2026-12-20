import { Navigate, useLocation } from 'react-router-dom';
import { generalAccountReports } from './report-catalog';

const ReportRedirect = ({ alias }) => {
  const { search } = useLocation();
  const report = generalAccountReports.find(
    (item) => item.id === alias.reportId
  );
  const params = new URLSearchParams(search);
  params.set(report.modeField, alias.mode);
  return <Navigate replace to={`/${report.id}?${params}`} />;
};

export default ReportRedirect;
