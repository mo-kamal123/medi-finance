import { useQuery } from '@tanstack/react-query';
import ReportFilters from '../general-accounts/report-filters';
import { arabicReportValue } from '../../../shared/utils/report-presentation';
import PartySearchSelect from '../../../shared/ui/party-search-select';
import SearchableSelect from '../../../shared/ui/searchable-select';
import {
  BankFilter,
  BankAccountFilter,
  CurrencyFilter,
} from '../../../shared/ui/bank-filter-selects';
import { useTaxes } from '../../transactions/invoices/shared/hooks/invoices.queries';
import {
  getProviderClasses,
  getImportanceLevels,
  getSupplierStatuses,
  getGovernorates,
} from '../../master-data/suppliers/api/suppliers.api';

const lookupApis = {
  providerClass: getProviderClasses,
  importanceLevel: getImportanceLevels,
  partyStatus: getSupplierStatuses,
  status: getSupplierStatuses,
  governorate: getGovernorates,
  governorateId: getGovernorates,
};

const SupplierLookup = ({ field, valueMode, ...props }) => {
  const {
    data = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['supplier-report-lookups', field],
    queryFn: lookupApis[field],
    staleTime: 300000,
  });
  return (
    <SearchableSelect
      {...props}
      disabled={isLoading || isError}
      placeholder={
        isLoading ? 'جاري التحميل...' : isError ? 'تعذر تحميل الخيارات' : 'الكل'
      }
      options={data.map((item) => ({
        value: String(
          valueMode === 'id' ? item.id : (item.name ?? item.nameAr ?? item.id)
        ),
        label: arabicReportValue(
          item.nameAr || item.name || item.nameEn || String(item.id),
          field
        ),
      }))}
    />
  );
};

const TaxFilter = (props) => {
  const { data = [], isLoading } = useTaxes();
  return (
    <SearchableSelect
      {...props}
      placeholder={isLoading ? 'جاري التحميل...' : 'كل الضرائب'}
      options={data.map((tax) => ({
        value: String(tax.taxID ?? tax.taxId ?? tax.id),
        label:
          tax.taxNameAr ||
          tax.nameAr ||
          tax.taxName ||
          tax.name ||
          tax.nameEn ||
          tax.taxCode,
      }))}
    />
  );
};

const SupplierReportFilters = ({ report, filters, onChange }) => (
  <ReportFilters
    report={report}
    filters={filters}
    onChange={onChange}
    renderField={(field, props) => {
      if (report.fieldOptions?.[field]) return null;
      if (field === 'supplierId')
        return (
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {props.label}
            </label>
            <PartySearchSelect
              type="supplier"
              value={props.value}
              onChange={props.onChange}
              placeholder="ابحث باسم المورد"
            />
          </div>
        );
      if (lookupApis[field])
        return (
          <SupplierLookup
            {...props}
            field={field}
            valueMode={report.lookupValues}
          />
        );
      if (field === 'bankId') return <BankFilter {...props} />;
      if (field === 'bankAccountId')
        return <BankAccountFilter {...props} bankId={filters.bankId} />;
      if (field === 'currencyId') return <CurrencyFilter {...props} />;
      if (field === 'taxId') return <TaxFilter {...props} />;
      return null;
    }}
  />
);

export default SupplierReportFilters;
