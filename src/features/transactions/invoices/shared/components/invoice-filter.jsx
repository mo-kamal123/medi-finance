import { transactionName } from '../../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
// Invoice list filter bar UI.

import { useEffect, useMemo, useRef, useState } from 'react';
import DateInput from '../../../../../shared/ui/date-input';
import FormInput from '../../../../../shared/ui/input';
import SearchableSelect from '../../../../../shared/ui/searchable-select';
import FilterBar from '../../../../../shared/ui/filter-bar';
import { useDebounce } from '../../../../../shared/lib/use-debounce';
import { useInvoiceStatuses } from '../hooks/invoices.queries';
import { INVOICE_STATUS_OPTIONS } from '../utils/mapInvoiceToFormValues';
import { Search } from 'lucide-react';
const DEFAULT_INVOICE_FILTERS = {
  invoiceNumber: '',
  statusId: '',
  invoiceTypeId: '',
  customerId: '',
  supplierId: '',
  fromDate: '',
  toDate: '',
  pageNumber: 1,
  pageSize: 10,
};
const countActiveFilters = (
  filters,
  { exclude = ['pageNumber', 'pageSize'] } = {}
) => {
  return Object.entries(filters).filter(([key, value]) => {
    if (exclude.includes(key)) return false;
    return value !== '' && value !== null && value !== undefined;
  }).length;
};
const InvoiceFilters = ({
  filters,
  setFilters,
  invoiceTypes,
  customers,
  suppliers,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const [localInvoiceNumber, setLocalInvoiceNumber] = useState(
    filters.invoiceNumber || ''
  );
  const debouncedInvoiceNumber = useDebounce(localInvoiceNumber, 500);
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setFilters((prev) => ({
      ...prev,
      invoiceNumber: debouncedInvoiceNumber,
      pageNumber: 1,
    }));
  }, [debouncedInvoiceNumber]);
  useEffect(() => {
    setLocalInvoiceNumber(filters.invoiceNumber || '');
  }, [filters.invoiceNumber]);
  const { data: invoiceStatuses = [] } = useInvoiceStatuses();
  const statusOptions =
    invoiceStatuses.length > 0
      ? invoiceStatuses.map((status) => ({
          value: String(status.id ?? status.statusId),
          label:
            transactionName(status, 'name') ?? status.name ?? status.nameEn,
        }))
      : INVOICE_STATUS_OPTIONS;
  const invoiceTypeOptions =
    invoiceTypes?.map((type) => ({
      value: type.id ?? type.invoiceTypeID,
      label: transactionName(type, 'name'),
    })) || [];
  const customerOptions =
    customers?.map((customer) => ({
      value: customer.id ?? customer.customerID,
      label: transactionName(customer, 'customerName'),
    })) || [];
  const supplierOptions =
    suppliers?.map((supplier) => ({
      value: supplier.id ?? supplier.supplierID,
      label: transactionName(supplier, 'supplierName'),
    })) || [];
  const handleChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
      pageNumber: 1,
    }));
  };
  const handleReset = () => {
    setFilters((prev) => ({
      ...DEFAULT_INVOICE_FILTERS,
      pageSize: prev.pageSize,
    }));
    setLocalInvoiceNumber('');
  };
  const activeFilterCount = useMemo(
    () => countActiveFilters(filters),
    [filters]
  );
  const extraFilterCount = useMemo(
    () =>
      countActiveFilters(filters, {
        exclude: ['pageNumber', 'pageSize', 'invoiceNumber', 'statusId'],
      }),
    [filters]
  );
  const primaryFilters = [
    <FormInput
      key="invoiceNumber"
      label={transactionT('labels.invoiceNumber')}
      icon={Search}
      value={localInvoiceNumber}
      onChange={(event) => setLocalInvoiceNumber(event.target.value)}
      placeholder={transactionT('labels.searchByInvoiceNumber')}
      autoFocus
    />,
    <SearchableSelect
      key="status"
      label={transactionT('labels.status')}
      value={filters.statusId || ''}
      onChange={(event) => handleChange('statusId', event.target.value)}
      placeholder={transactionT('labels.allStatuses')}
      options={statusOptions}
    />,
    <SearchableSelect
      key="type"
      label={transactionT('labels.invoiceType')}
      value={filters.invoiceTypeId || ''}
      onChange={(event) => handleChange('invoiceTypeId', event.target.value)}
      placeholder={transactionT('labels.allTypes')}
      options={invoiceTypeOptions}
    />,
    <SearchableSelect
      key="customer"
      label={transactionT('labels.customer')}
      value={filters.customerId || ''}
      onChange={(event) => handleChange('customerId', event.target.value)}
      placeholder={transactionT('labels.allCustomers')}
      options={customerOptions}
    />,
  ];
  const extraFilters = [
    <SearchableSelect
      key="supplier"
      label={transactionT('labels.supplier')}
      value={filters.supplierId || ''}
      onChange={(event) => handleChange('supplierId', event.target.value)}
      placeholder={transactionT('labels.allSuppliers')}
      options={supplierOptions}
    />,
    <DateInput
      key="from"
      label={transactionT('labels.fromDate')}
      value={filters.fromDate || ''}
      onChange={(event) => handleChange('fromDate', event.target.value)}
    />,
    <DateInput
      key="to"
      label={transactionT('labels.toDate')}
      value={filters.toDate || ''}
      onChange={(event) => handleChange('toDate', event.target.value)}
    />,
  ];
  return (
    <FilterBar
      primaryFilters={primaryFilters}
      extraFilters={extraFilters}
      onReset={handleReset}
      activeCount={activeFilterCount}
      extraCount={extraFilterCount}
    />
  );
};
export default InvoiceFilters;
