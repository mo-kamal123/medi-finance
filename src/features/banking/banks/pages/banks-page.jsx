import { bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import PageHeading from '../../../../shared/ui/page-heading';
import { useState } from 'react';
import { Landmark, Eye, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import FormInput from '../../../../shared/ui/input';
import Pagination from '../../../../shared/ui/pagination';
import Table from '../../../../shared/ui/table';
import ConfirmModal from '../../../../shared/ui/modal';
import { paginateItems } from '../../../../shared/utils/list-utils';
import { useBanks } from '../hooks/banks.queries';
import { useDeleteBank } from '../hooks/banks.mutations';
const BanksPage = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [isActive, setIsActive] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { mutate: deleteBank } = useDeleteBank();
  const filters = {
    ...(search
      ? {
          search,
        }
      : {}),
    ...(isActive === ''
      ? {}
      : {
          isActive: isActive === 'true',
        }),
  };
  const { data = [], isLoading } = useBanks(filters);
  const pagination = paginateItems(data, pageNumber, pageSize);
  const handleReset = () => {
    setSearch('');
    setIsActive('');
    setPageNumber(1);
  };
  const columns = [
    {
      header: bankT('labels.bankCode'),
      key: 'bankCode',
    },
    {
      header: bankT('labels.nameInArabic'),
      key: 'bankNameAr',
    },
    {
      header: bankT('labels.nameInEnglish'),
      key: 'bankNameEn',
    },
    {
      header: bankT('labels.swiftCode'),
      key: 'swiftCode',
    },
    {
      header: bankT('labels.phone'),
      key: 'phone',
    },
    {
      header: bankT('labels.accountCount'),
      key: 'accountCount',
    },
    {
      header: bankT('labels.status'),
      key: 'isActive',
      type: 'custom',
      render: (row) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${row.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
        >
          {row.isActive ? bankT('labels.active') : bankT('labels.inactive')}
        </span>
      ),
    },
    {
      header: bankT('labels.actions'),
      key: 'actions',
      type: 'custom',
      render: (row) => (
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => navigate(`/banks/${row.bankID}`)}
            className="text-gray-500 hover:text-blue-800"
            title={bankT('labels.view')}
          >
            <Eye size={18} />
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              setDeleteTarget(row);
            }}
            className="text-red-500 hover:text-red-700"
            title={bankT('labels.delete')}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ),
    },
  ];
  return (
    <div className="py-6 ps-6 pe-2 space-y-4">
      <Breadcrumb
        items={[
          {
            label: bankT('labels.banks'),
          },
        ]}
      />

      <div className="flex justify-between items-center bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex flex-col gap-1">
          <PageHeading icon={<Landmark size={20} />}>
            <h1 className="text-2xl font-bold">{bankT('labels.banks')}</h1>
            <p className="text-sm text-gray-600">
              {bankT('labels.manageBankInformation')}
            </p>
          </PageHeading>
        </div>

        <button
          onClick={() => navigate('/banks/new')}
          className="bg-primary text-white px-4 py-2 flex items-center gap-3 rounded-lg hover:bg-primary/90"
        >
          <Plus size={16} /> {bankT('labels.addBank')}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_14rem_auto] gap-4">
        <FormInput
          label={bankT('labels.search')}
          value={search}
          icon={Search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPageNumber(1);
          }}
          containerClass="min-w-0"
          placeholder={bankT('labels.bankNameOrCode')}
        />

        <FormInput
          as="select"
          label={bankT('labels.status')}
          value={isActive}
          onChange={(event) => {
            setIsActive(event.target.value);
            setPageNumber(1);
          }}
        >
          <option value="">{bankT('labels.allStatuses')}</option>
          <option value="true">{bankT('labels.active')}</option>
          <option value="false">{bankT('labels.inactive')}</option>
        </FormInput>

        <div className="flex items-end justify-end">
          {search !== '' || isActive !== '' ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 text-sm text-gray-600 transition-colors hover:text-gray-900"
            >
              <RotateCcw size={16} />
              {bankT('labels.clearFilters')}
            </button>
          ) : null}
        </div>
      </div>

      <Table
        columns={columns}
        data={pagination.items}
        loading={isLoading}
        onRowClick={(row) => navigate(`/banks/${row.bankID}`)}
      />

      <Pagination
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        pageSize={pagination.pageSize}
        onPageChange={setPageNumber}
        onPageSizeChange={(value) => {
          setPageSize(value);
          setPageNumber(1);
        }}
      />

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setIsDeleting(true);
            deleteBank(deleteTarget.bankID, {
              onSettled: () => setIsDeleting(false),
            });
          }
          setDeleteTarget(null);
        }}
        isLoading={isDeleting}
        loadingText={bankT('labels.deleting')}
        title={bankT('labels.confirmBankDeletion')}
        description={bankT('labels.deleteBank', {
          value1: bankingName(deleteTarget, 'bankName'),
        })}
        confirmText={bankT('labels.yesDelete')}
        cancelText={bankT('labels.cancel')}
      />
    </div>
  );
};
export default BanksPage;
