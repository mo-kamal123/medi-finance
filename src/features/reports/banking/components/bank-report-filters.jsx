import ReportFilters from '../../general-accounts/report-filters';
import {
  BankFilter,
  BankAccountFilter,
  CurrencyFilter,
} from '../../../../shared/ui/bank-filter-selects';

const BankReportFilters = ({ report, filters, onChange }) => (
  <ReportFilters
    report={report}
    filters={filters}
    onChange={onChange}
    renderField={(field, props) => {
      if (field === 'bankId') return <BankFilter {...props} />;
      if (field === 'bankAccountId')
        return <BankAccountFilter {...props} bankId={filters.bankId} />;
      if (field === 'currencyId') return <CurrencyFilter {...props} />;
      return null;
    }}
  />
);

export default BankReportFilters;
