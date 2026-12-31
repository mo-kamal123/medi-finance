import { userManagementT } from '../user-management-i18n.js';
import { useTranslation as useUserManagementTranslation } from 'react-i18next';
import { useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import FormInput from '../../../shared/ui/input';
import SearchableSelect from '../../../shared/ui/searchable-select';
import Table from '../../../shared/ui/table';
import Pagination from '../../../shared/ui/pagination';
import PageHeading from '../../../shared/ui/page-heading';
const ManagementTablePage = ({
  title,
  description,
  data,
  columns,
  searchKeys,
  searchPlaceholder,
  roleOptions,
  headerAction,
  headerIcon,
  onRowClick,
  serverPagination,
  serverFilters,
  loading = false,
  error,
  errorMessage = userManagementT('userManagement:labels.unableToLoadUsers'),
  onRetry,
  isDemo = true,
}) => {
  const { t: managementT } = useUserManagementTranslation('userManagement');
  const [localSearch, setSearch] = useState('');
  const [localStatus, setStatus] = useState('');
  const search = serverFilters?.search ?? localSearch;
  const status = serverFilters?.status ?? localStatus;
  const [roleId, setRoleId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const query = search.trim().toLocaleLowerCase('ar');
  const filtered = serverFilters
    ? data
    : data.filter(
        (row) =>
          (!status || row.status === status) &&
          (!roleId || row.roleId === roleId) &&
          searchKeys.some((key) =>
            String(row[key] ?? '')
              .toLocaleLowerCase('ar')
              .includes(query)
          )
      );
  const totalPages = serverPagination
    ? Math.max(1, serverPagination.totalPages)
    : Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage =
    serverPagination?.pageNumber ?? Math.min(page, totalPages);
  const updateFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: managementT('labels.userManagement'),
          },
          {
            label: title,
          },
        ]}
      />
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <PageHeading icon={headerIcon}>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="mt-1 text-sm text-gray-600">{description}</p>
          </PageHeading>
          {headerAction}
        </div>
        {isDemo && (
          <p className="mt-3 inline-block rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {managementT('labels.sampleDataForPreviewOnly')}
          </p>
        )}
      </div>

      <div className="relative grid grid-cols-1 items-end gap-4 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-2 xl:grid-cols-4">
        <FormInput
          label={
            serverPagination && !serverFilters
              ? managementT('labels.searchThisPage')
              : managementT('labels.search')
          }
          aria-label={
            serverPagination && !serverFilters
              ? managementT('labels.searchThisPage')
              : managementT('labels.search')
          }
          value={search}
          icon={Search}
          onChange={(event) =>
            serverFilters
              ? serverFilters.onChange({
                  search: event.target.value,
                  status,
                })
              : updateFilter(setSearch, event.target.value)
          }
          placeholder={searchPlaceholder}
          containerClass={serverFilters ? 'xl:col-span-3' : 'xl:col-span-2'}
        />
        {roleOptions && (
          <SearchableSelect
            label={managementT('labels.role')}
            value={roleId}
            onChange={(event) => updateFilter(setRoleId, event.target.value)}
            options={[
              {
                value: '',
                label: managementT('labels.allRoles'),
              },
              ...roleOptions,
            ]}
          />
        )}
        <SearchableSelect
          label={managementT('labels.status')}
          value={status}
          onChange={(event) =>
            serverFilters
              ? serverFilters.onChange({
                  search,
                  status: event.target.value,
                })
              : updateFilter(setStatus, event.target.value)
          }
          options={[
            {
              value: '',
              label: managementT('labels.allStatuses'),
            },
            {
              value: 'active',
              label: managementT('labels.active'),
            },
            {
              value: 'inactive',
              label: managementT('labels.inactive'),
            },
          ]}
        />
        {(search || status || roleId) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatus('');
              setRoleId('');
              setPage(1);
              serverFilters?.onChange({
                search: '',
                status: '',
              });
            }}
            aria-label={managementT('labels.clearFilters')}
            title={managementT('labels.clearFilters')}
            className="absolute top-0 end-0 inline-flex h-11 items-center justify-center px-4 text-gray-600 hover:text-red-600"
          >
            <RotateCcw size={16} />
          </button>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {errorMessage}
          <button type="button" onClick={onRetry} className="mx-3 underline">
            {managementT('labels.retry')}
          </button>
        </div>
      ) : (
        <>
          <Table
            loading={loading}
            onRowClick={onRowClick}
            columns={columns}
            data={
              serverPagination
                ? filtered
                : filtered.slice(
                    (currentPage - 1) * pageSize,
                    currentPage * pageSize
                  )
            }
            emptyMessage={managementT('labels.noMatchingSearchResults')}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={serverPagination?.pageSize ?? pageSize}
            onPageChange={serverPagination?.onPageChange ?? setPage}
            onPageSizeChange={
              serverPagination?.onPageSizeChange ??
              ((value) => updateFilter(setPageSize, value))
            }
          />
        </>
      )}
    </div>
  );
};
export default ManagementTablePage;
