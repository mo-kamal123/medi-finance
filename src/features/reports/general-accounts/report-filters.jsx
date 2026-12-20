import DateInput from '../../../shared/ui/date-input';
import FormInput from '../../../shared/ui/input';
import SearchableSelect from '../../../shared/ui/searchable-select';
import AccountSearchSelect from '../../transactions/entries/components/account-search-select';
import { useFinancialPeriods } from '../../transactions/invoices/shared/hooks/invoices.queries';
import useCostTree from '../../accounting/tree/cost-tree/hooks/use-cost-tree';
import { useJournalEntryStatuses } from '../../transactions/entries/hooks/entries.queries';
import {
  buildCostCenterOptions,
  JOURNAL_TYPES,
} from '../../transactions/entries/utils/journal-entry.utils';
import {
  reportBooleanFields,
  reportFieldLabels,
  reportNumberFields,
} from './report-catalog';

const PeriodFilter = (props) => {
  const { data: periods = [], isLoading } = useFinancialPeriods();
  return (
    <SearchableSelect
      {...props}
      placeholder={isLoading ? 'جاري التحميل...' : 'اختر الفترة المالية'}
      options={periods.map((period) => ({
        value: String(period.financialPeriodID),
        label: period.nameAr || period.financialPeriodNameAr || period.nameEn,
      }))}
    />
  );
};

const CostCenterFilter = (props) => {
  const { data: tree = [], isLoading } = useCostTree();
  return (
    <SearchableSelect
      {...props}
      placeholder={isLoading ? 'جاري التحميل...' : 'اختر مركز التكلفة'}
      options={buildCostCenterOptions(tree)}
    />
  );
};

const StatusFilter = (props) => {
  const { data: statuses = [] } = useJournalEntryStatuses();
  return (
    <SearchableSelect
      {...props}
      options={statuses.map((status) => ({
        value: status.name || String(status.id),
        label: status.name,
      }))}
      placeholder="كل الحالات"
    />
  );
};

const ReportFilters = ({ report, filters, onChange }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {report.fields.map((field) => {
      const label = `${reportFieldLabels[field]}${report.required?.includes(field) ? ' *' : ''}`;
      const props = {
        label,
        value: filters[field] ?? '',
        onChange: (event) => onChange(field, event.target.value),
      };
      if (
        field === 'accountId' ||
        field === 'cashAccountId' ||
        field === 'parentAccountId'
      )
        return (
          <div key={field}>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {label}
            </label>
            <AccountSearchSelect
              value={props.value}
              onChange={props.onChange}
            />
          </div>
        );
      if (field === 'financialPeriodId')
        return <PeriodFilter key={field} {...props} />;
      if (field === 'costCenterId')
        return <CostCenterFilter key={field} {...props} />;
      if (field === 'status') return <StatusFilter key={field} {...props} />;
      if (field === 'journalType')
        return (
          <SearchableSelect
            key={field}
            {...props}
            options={JOURNAL_TYPES}
            placeholder="كل الأنواع"
          />
        );
      if (reportBooleanFields.includes(field))
        return (
          <SearchableSelect
            key={field}
            {...props}
            options={[
              { value: 'true', label: 'نعم' },
              { value: 'false', label: 'لا' },
            ]}
            placeholder="بدون تحديد"
          />
        );
      if (field.toLowerCase().includes('date'))
        return <DateInput key={field} {...props} />;
      return (
        <FormInput
          key={field}
          id={`report-${field}`}
          {...props}
          {...(reportNumberFields.includes(field)
            ? { type: 'number', min: 1, step: 1 }
            : {})}
        />
      );
    })}
  </div>
);

export default ReportFilters;
