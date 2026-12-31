import {
  masterDataT,
  masterDataName,
  masterDataLocale,
} from '../../master-data-i18n.js';
import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import PageHeading from '../../../../shared/ui/page-heading';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Check, Paperclip, Search, X } from 'lucide-react';
import FormInput from '../../../../shared/ui/input';
import NormalSelect from '../../../../shared/ui/NormalSelect';
import FilterBar from '../../../../shared/ui/filter-bar';
import PageLoader from '../../../../shared/ui/page-loader';
import Pagination from '../../../../shared/ui/pagination';
import Table from '../../../../shared/ui/table';
import PartyLedgerButton from '../../../../shared/ui/party-ledger-button';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import { useDebounce } from '../../../../shared/lib/use-debounce';
import { formatFileSize } from '../../../../shared/utils/formatters';
import { useSuppliers, useGovernorates } from '../hooks/suppliers.queries';
const STATUS_OPTIONS = [
  {
    value: 'activated',
    get label() {
      return masterDataT('masterData:labels.active');
    },
  },
  {
    value: 'Deactived',
    get label() {
      return masterDataT('masterData:labels.inactive');
    },
  },
  {
    value: 'pending',
    get label() {
      return masterDataT('masterData:labels.pending');
    },
  },
  {
    value: 'hold',
    get label() {
      return masterDataT('masterData:labels.onHold');
    },
  },
];
const CLASS_OPTIONS = ['A', 'B', 'C', 'P'].map((value) => ({
  value,
  get label() {
    return value;
  },
}));
const IMPORTANCE_OPTIONS = ['A', 'AA', 'AKK', 'Y', 'X'].map((value) => ({
  value,
  get label() {
    return value;
  },
}));
const StatusBadge = ({ statusName }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const normalized = String(statusName || '')
    .trim()
    .toLowerCase();
  let color = 'bg-gray-100 text-gray-700';
  let label = statusName || dataT('labels.unknown');
  if (normalized.startsWith('deactiv') || normalized.includes('inactiv')) {
    color = 'bg-red-100 text-red-700';
    label = dataT('labels.inactive');
  } else if (normalized.startsWith('activ') || normalized === 'active') {
    color = 'bg-emerald-100 text-emerald-700';
    label = dataT('labels.active');
  } else if (normalized === 'hold' || normalized === 'pending') {
    color = 'bg-amber-100 text-amber-700';
    label =
      normalized === 'hold' ? dataT('labels.onHold') : dataT('labels.pending');
  }
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${color}`}>
      {label}
    </span>
  );
};
const BooleanBadge = ({ value }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  return value ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">
      <Check size={14} />
      {dataT('labels.yes')}
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-500">
      {dataT('labels.no')}
    </span>
  );
};
const Columns = [
  {
    get header() {
      return masterDataT('masterData:labels.supplierCode');
    },
    key: 'supplierID',
  },
  {
    get header() {
      return masterDataT('masterData:labels.supplierName');
    },
    key: 'supplierNameAr',
    type: 'custom',
    render: (row) => masterDataName(row, 'supplierName') || '-',
  },
  {
    get header() {
      return masterDataT('masterData:labels.category');
    },
    key: 'categoryName',
  },
  {
    get header() {
      return masterDataT('masterData:labels.branchCount');
    },
    key: 'locationsCount',
  },
  {
    get header() {
      return masterDataT('masterData:labels.status');
    },
    key: 'status',
    type: 'custom',
    render: (row) => <StatusBadge statusName={row.status} />,
  },
  {
    get header() {
      return masterDataT('masterData:labels.worksWithMedicard');
    },
    key: 'providerWorkWithMedicard',
    type: 'custom',
    render: (row) => <BooleanBadge value={row.providerWorkWithMedicard} />,
  },
  {
    get header() {
      return masterDataT('masterData:labels.medicardOnly');
    },
    key: 'isMedicardProvider',
    type: 'custom',
    render: (row) => <BooleanBadge value={row.isMedicardProvider} />,
  },
  {
    get header() {
      return masterDataT('masterData:labels.supplierClass');
    },
    key: 'providerClass',
  },
  {
    get header() {
      return masterDataT('masterData:labels.taxNumber');
    },
    key: 'taxNumber',
  },
  {
    get header() {
      return masterDataT('masterData:labels.allowChronicConditionsOnPortal');
    },
    key: 'allowChronicOnPortal',
    type: 'custom',
    render: (row) => <BooleanBadge value={row.allowChronicOnPortal} />,
  },
  {
    get header() {
      return masterDataT('masterData:labels.headOfficeGovernorate');
    },
    key: 'headQuartersGovernorate',
  },
  {
    get header() {
      return masterDataT('masterData:labels.attachments');
    },
    key: 'attachments',
    type: 'custom',
    render: (row, _, openAttachments) => (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          openAttachments(row);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
      >
        <Paperclip size={14} />
        {(row.attachments || []).length}
      </button>
    ),
  },
  {
    get header() {
      return masterDataT('masterData:labels.accountStatement');
    },
    key: 'ledger',
    type: 'custom',
    render: (row) => (
      <PartyLedgerButton
        partyType="supplier"
        partyId={row.supplierID ?? row.id}
      />
    ),
  },
];
const AttachmentsModal = ({ supplier, onClose }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  if (!supplier) return null;
  const attachments = supplier.attachments || [];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl text-start">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {dataT('labels.supplierAttachments')}
            </h3>
            <p className="text-sm text-gray-500">
              {masterDataName(supplier, 'supplierName') ||
                supplier.supplierNameEn}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-6">
          {attachments.length === 0 ? (
            <div className="py-10 text-center text-gray-400">
              {dataT('labels.noAttachments')}
            </div>
          ) : (
            <div className="space-y-3">
              {attachments.map((file) => (
                <a
                  key={file.attachmentID}
                  href={file.filePath}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Paperclip size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {file.fileName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(file.fileSize)} ·{' '}
                        {file.uploadDate
                          ? new Date(file.uploadDate).toLocaleDateString(
                              masterDataLocale(),
                              {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                              }
                            )
                          : '-'}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-primary">
                    {dataT('labels.view')}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
const SuppliersPage = () => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(null);
  const [providerClass, setProviderClass] = useState(null);
  const [importanceLevel, setImportanceLevel] = useState(null);
  const [governorateId, setGovernorateId] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [attachmentsSupplier, setAttachmentsSupplier] = useState(null);
  const debouncedSearchTerm = useDebounce(search, 500);
  const activeFilterCount = useMemo(
    () =>
      [
        search.trim(),
        status,
        providerClass,
        importanceLevel,
        governorateId,
      ].filter((v) => v !== null && v !== '').length,
    [search, status, providerClass, importanceLevel, governorateId]
  );
  const handleReset = () => {
    setSearch('');
    setStatus(null);
    setProviderClass(null);
    setImportanceLevel(null);
    setGovernorateId(null);
    setPageNumber(1);
  };
  const { data: governorates = [] } = useGovernorates();
  const { data: response, isLoading } = useSuppliers({
    search: debouncedSearchTerm || undefined,
    status: status ?? undefined,
    providerClass: providerClass ?? undefined,
    importanceLevel: importanceLevel ?? undefined,
    governorateId: governorateId ?? undefined,
    pageNumber,
    pageSize,
  });
  const { items: suppliers = [], totalPages = 1 } = response || {};
  if (isLoading && !response) {
    return <PageLoader label={dataT('labels.loadingSuppliers')} />;
  }
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: dataT('labels.suppliers'),
          },
        ]}
      />

      <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <PageHeading icon={<Building2 size={20} />}>
            <h1 className="text-xl font-bold md:text-2xl">
              {dataT('labels.suppliers')}
            </h1>
            <p className="text-sm text-gray-600">
              {dataT('labels.manageAllSuppliers')}
            </p>
          </PageHeading>
        </div>
      </div>

      <FilterBar
        primaryFilters={[
          <FormInput
            key="search"
            label={dataT('labels.supplierName')}
            icon={Search}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPageNumber(1);
            }}
            placeholder={dataT('labels.searchBySupplierName')}
            autoFocus
          />,
          <NormalSelect
            key="status"
            label={dataT('labels.status')}
            options={STATUS_OPTIONS}
            value={status || ''}
            onChange={(event) => {
              setStatus(event.target.value || null);
              setPageNumber(1);
            }}
            isClearable
            placeholder={dataT('labels.allStatuses')}
          />,
          <NormalSelect
            key="class"
            label={dataT('labels.supplierClass')}
            options={CLASS_OPTIONS}
            value={providerClass || ''}
            onChange={(event) => {
              setProviderClass(event.target.value || null);
              setPageNumber(1);
            }}
            isClearable
            placeholder={dataT('labels.allClasses')}
          />,
          <NormalSelect
            key="importance"
            label={dataT('labels.importanceLevel')}
            options={IMPORTANCE_OPTIONS}
            value={importanceLevel || ''}
            onChange={(event) => {
              setImportanceLevel(event.target.value || null);
              setPageNumber(1);
            }}
            isClearable
            placeholder={dataT('labels.allLevels')}
          />,
        ]}
        extraFilters={[
          <NormalSelect
            key="governorate"
            label={dataT('labels.governorate')}
            options={governorates.map((governorate) => ({
              value: governorate.id,
              label: masterDataName(governorate, 'name'),
            }))}
            value={governorateId ?? ''}
            onChange={(event) => {
              setGovernorateId(event.target.value || null);
              setPageNumber(1);
            }}
            isClearable
            placeholder={dataT('labels.allGovernorates')}
          />,
        ]}
        onReset={handleReset}
        activeCount={activeFilterCount}
        extraCount={governorateId !== null && governorateId !== '' ? 1 : 0}
      />

      <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-white [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
        <Table
          columns={Columns}
          data={suppliers}
          loading={isLoading}
          extraRenderArg={setAttachmentsSupplier}
          onRowClick={(row) =>
            navigate(`/suppliers/${row.supplierID || row.id}`)
          }
        />
      </div>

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

      <AttachmentsModal
        supplier={attachmentsSupplier}
        onClose={() => setAttachmentsSupplier(null)}
      />
    </div>
  );
};
export default SuppliersPage;
