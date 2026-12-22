import DateInput from '../../../shared/ui/date-input';
import AdditionalFilters from '../../../shared/ui/additional-filters';
import { arabicReportValue } from '../../../shared/utils/report-presentation';
import FormInput from '../../../shared/ui/input';
import SearchableSelect from '../../../shared/ui/searchable-select';
import AccountSearchSelect from '../../transactions/entries/components/account-search-select';
import { useFinancialPeriods } from '../../transactions/invoices/shared/hooks/invoices.queries';
import useCostTree from '../../accounting/tree/cost-tree/hooks/use-cost-tree';
import {
  useJournalEntryStatuses,
  useJournalEntryTypes,
} from '../../transactions/entries/hooks/entries.queries';
import { buildCostCenterOptions } from '../../transactions/entries/utils/journal-entry.utils';
import {
  reportBooleanFields,
  reportFieldLabels,
  reportNumberFields,
  reportDecimalFields,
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
        label: arabicReportValue(status.nameAr || status.name, 'status'),
      }))}
      placeholder="كل الحالات"
    />
  );
};

const JournalTypeFilter = (props) => {
  const types = useJournalEntryTypes();
  return (
    <SearchableSelect
      {...props}
      options={types.data ?? []}
      placeholder={
        types.isPending ? 'جاري تحميل أنواع القيود...' : 'كل الأنواع'
      }
      disabled={types.isPending || types.isError}
      error={types.isError ? 'تعذر تحميل أنواع القيود' : undefined}
    />
  );
};

const ReportFilters = ({ report, filters, onChange, renderField }) => {
  const mainFields = report.primaryFields ?? [
    'accountId',
    'cashAccountId',
    'financialPeriodId',
    'date',
    'fromDate',
    'toDate',
  ];
  const primaryFields = report.fields.filter(
    (field) => mainFields.includes(field) || report.required?.includes(field)
  );
  const additionalFields = report.fields.filter(
    (field) => !mainFields.includes(field) && !report.required?.includes(field)
  );
  const renderFields = (fields) =>
    fields.map((field) => {
      const label = `${reportFieldLabels[field]}${report.required?.includes(field) ? ' *' : ''}`;
      const props = {
        label,
        value: filters[field] ?? '',
        onChange: (event) => onChange(field, event.target.value),
      };
      const customField = renderField?.(field, props);
      if (customField) return <div key={field}>{customField}</div>;
      if (report.fieldOptions?.[field])
        return (
          <SearchableSelect
            key={field}
            {...props}
            options={report.fieldOptions[field]}
            placeholder="الكل"
          />
        );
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
        return <JournalTypeFilter key={field} {...props} />;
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
            : reportDecimalFields.includes(field)
              ? { type: 'number', min: 0, step: 'any' }
              : {})}
        />
      );
    });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {renderFields(primaryFields)}
      </div>
      {additionalFields.length > 0 && (
        <AdditionalFilters>{renderFields(additionalFields)}</AdditionalFilters>
      )}
    </div>
  );
};

export default ReportFilters;
