import { masterDataName } from '../../master-data-i18n.js';
import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import PageHeading from '../../../../shared/ui/page-heading';
import { useEffect, useState } from 'react';
import FormInput from '../../../../shared/ui/input';
import FilterBar from '../../../../shared/ui/filter-bar';
import SearchableSelect from '../../../../shared/ui/searchable-select';
import PageLoader from '../../../../shared/ui/page-loader';
import Pagination from '../../../../shared/ui/pagination';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import CustomerTable from '../components/customer-table';
import {
  useCustomers,
  useCustomerCategories,
} from '../hooks/customers.queries';
import { Users, Search } from 'lucide-react';
const CustomersPage = () => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const [filters, setFilters] = useState({});
  const [appliedFilters, setAppliedFilters] = useState({});
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { data: categories = [], isLoading: isLoadingCategories } =
    useCustomerCategories();
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedFilters(filters);
      setPageNumber(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);
  const { data: response, isLoading } = useCustomers({
    ...Object.fromEntries(
      Object.entries(appliedFilters)
        .map(([key, value]) => [key, value.trim()])
        .filter(([, value]) => value !== '')
    ),
    pageNumber,
    pageSize,
  });
  const { items: customers = [], totalPages = 1 } = response || {};
  if (isLoading) return <PageLoader label={dataT('labels.loadingCustomers')} />;
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: dataT('labels.customers'),
          },
        ]}
      />
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex flex-col gap-1">
          <PageHeading icon={<Users size={20} />}>
            <h1 className="text-2xl font-bold">{dataT('labels.customers')}</h1>
            <p className="text-sm text-gray-600">
              {dataT('labels.manageAllCustomers')}
            </p>
          </PageHeading>
        </div>
      </div>

      <FilterBar
        gridClassName="lg:grid-cols-4 xl:grid-cols-4!"
        activeCount={
          Object.values(filters).filter((value) => value.trim()).length
        }
        onReset={() => {
          setFilters({});
          setAppliedFilters({});
          setPageNumber(1);
        }}
        primaryFilters={[
          <FormInput
            key="search"
            label={dataT('labels.search')}
            aria-label={dataT('labels.search')}
            value={filters.search ?? ''}
            icon={Search}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                search: event.target.value,
              }))
            }
            placeholder={dataT('labels.searchByCodeOrName')}
            autoFocus
          />,
          <SearchableSelect
            key="status"
            label={dataT('labels.status')}
            placeholder={dataT('labels.allStatuses')}
            value={filters.status ?? ''}
            options={[
              {
                value: '',
                label: dataT('labels.allStatuses'),
              },
              {
                value: 'Deactived',
                label: dataT('labels.inactive'),
              },
              {
                value: 'Activated',
                label: dataT('labels.active'),
              },
              {
                value: 'Hold',
                label: dataT('labels.onHold'),
              },
            ]}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                status: event.target.value,
              }))
            }
          />,
          <SearchableSelect
            key="category"
            label={dataT('labels.category')}
            placeholder={
              isLoadingCategories
                ? dataT('labels.loadingCategories')
                : dataT('labels.allCategories')
            }
            value={filters.category ?? ''}
            disabled={isLoadingCategories}
            options={[
              {
                value: '',
                label: dataT('labels.allCategories'),
              },
              ...categories.map((category) => ({
                value: String(category.id),
                label: masterDataName(category),
              })),
            ]}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                category: event.target.value,
              }))
            }
          />,
          <FormInput
            key="clientType"
            label={dataT('labels.customerType')}
            aria-label={dataT('labels.customerType')}
            placeholder={dataT('labels.enterCustomerType')}
            value={filters.clientType ?? ''}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                clientType: event.target.value,
              }))
            }
          />,
        ]}
      />

      <CustomerTable data={customers} />

      <Pagination
        currentPage={pageNumber}
        totalPages={totalPages}
        pageSize={pageSize}
        onPageChange={setPageNumber}
        onPageSizeChange={(value) => {
          setPageSize(value);
          setPageNumber(1);
        }}
      />
    </div>
  );
};
export default CustomersPage;
