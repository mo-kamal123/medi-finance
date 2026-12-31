import { bankingT, bankingName, bankingLabel } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import PageHeading from '../../../../shared/ui/page-heading';
import { useMemo, useState } from 'react';
import { CreditCard, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import FormInput from '../../../../shared/ui/input';
import NormalSelect from '../../../../shared/ui/NormalSelect';
import Pagination from '../../../../shared/ui/pagination';
import Table from '../../../../shared/ui/table';
import {
  matchesSearch,
  paginateItems,
} from '../../../../shared/utils/list-utils';
import { formatDate } from '../../../../shared/utils/formatters';
import { useCheques, useChequeStatuses } from '../hooks/cheques.queries';
import { useDeleteCheque } from '../hooks/cheques.mutations';
import { getChequeStatusClass } from '../utils/cheque-status';
const transactionTypeOptions = [
  {
    value: '',
    get label() {
      return bankingT('banking:labels.allTransactions');
    },
  },
  {
    value: 'RECEIPT',
    get label() {
      return bankingT('banking:labels.receipt');
    },
  },
  {
    value: 'PAYMENT',
    get label() {
      return bankingT('banking:labels.payment');
    },
  },
];
const ChequesPage = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [transactionType, setTransactionType] = useState('');
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { data = [], isLoading } = useCheques(
    Object.assign(
      {},
      status
        ? {
            status,
          }
        : {},
      transactionType
        ? {
            transactionType,
          }
        : {}
    )
  );
  const { data: receiptStatuses = [] } = useChequeStatuses(0);
  const { data: paymentStatuses = [] } = useChequeStatuses(1);
  const { mutate: deleteCheque } = useDeleteCheque();
  const statusOptions = (() => {
    const opts = [
      {
        value: '',
        label: bankT('labels.allStatuses'),
      },
    ];
    const seen = new Set();
    [...receiptStatuses, ...paymentStatuses].forEach((s) => {
      const value = s.Name || s.name || String(s.id ?? s.Id ?? s);
      if (seen.has(value)) return;
      seen.add(value);
      const label = bankingLabel(bankingName(s) || String(s));
      opts.push({
        value,
        label,
      });
    });
    return opts;
  })();
  const filteredCheques = useMemo(
    () =>
      (Array.isArray(data) ? data : []).filter((cheque) =>
        matchesSearch(
          cheque,
          [
            'chequeNumber',
            'customerNameAr',
            'supplierNameAr',
            'partyNameAr',
            'bankNameAr',
            'status',
            'statusNameAr',
          ],
          search
        )
      ),
    [data, search]
  );
  const pagination = useMemo(
    () => paginateItems(filteredCheques, pageNumber, pageSize),
    [filteredCheques, pageNumber, pageSize]
  );
  const columns = [
    {
      header: bankT('labels.chequeNumber'),
      key: 'chequeNumber',
    },
    {
      header: bankT('labels.chequeDate'),
      key: 'chequeDate',
      type: 'custom',
      render: (row) => formatDate(row.chequeDate),
    },
    {
      header: bankT('labels.value'),
      key: 'amount',
      type: 'custom',
      render: (row) => (
        <span className="font-bold text-main">{row.amount ?? 0}</span>
      ),
    },
    {
      header: bankT('labels.customerSupplier'),
      key: 'partyNameAr',
      type: 'custom',
      render: (row) =>
        bankingName(row, 'partyName') ||
        bankingName(row, 'customerName') ||
        bankingName(row, 'supplierName') ||
        '-',
    },
    {
      header: bankT('labels.bank'),
      key: 'bankNameAr',
      type: 'custom',
      render: (row) => bankingLabel(bankingName(row, 'bankName')) || '-',
    },
    {
      header: bankT('labels.receiptDate'),
      key: 'receiptDate',
      type: 'custom',
      render: (row) => formatDate(row.receiptDate),
    },
    {
      header: bankT('labels.status'),
      key: 'statusNameAr',
      type: 'custom',
      render: (row) => {
        const label = bankingName(row, 'statusName') || row.status || '-';
        return (
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${getChequeStatusClass(row.statusNameAr || row.statusName || row.status)}`}
          >
            {bankingLabel(label)}
          </span>
        );
      },
    },
    {
      header: bankT('labels.actions'),
      key: 'actions',
      type: 'custom',
      render: (row) => (
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => navigate(`/cheques/${row.chequeID}`)}
            className="text-gray-500 hover:text-blue-800"
            title={bankT('labels.open')}
          >
            <Eye size={18} />
          </button>
          <button
            onClick={() => {
              if (window.confirm(bankT('labels.deleteThisCheque'))) {
                deleteCheque(row.chequeID);
              }
            }}
            className="text-red-600 hover:text-red-800"
            title={bankT('labels.delete')}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ),
    },
  ];
  return (
    <div className="p-6 space-y-4">
      <Breadcrumb
        items={[
          {
            label: bankT('labels.cheques'),
          },
        ]}
      />

      <div className="flex justify-between items-center bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex flex-col gap-1">
          <PageHeading icon={<CreditCard size={20} />}>
            <h1 className="text-2xl font-bold">{bankT('labels.cheques')}</h1>
            <p className="text-sm text-gray-600">
              {bankT('labels.manageAndTrackCheques')}
            </p>
          </PageHeading>
        </div>

        <button
          onClick={() => navigate('/cheques/new')}
          className="bg-primary text-white px-2 py-2 flex justify-between items-center gap-3 rounded-lg hover:bg-primary/90"
        >
          <Plus size={16} /> {bankT('labels.addCheque')}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormInput
          label={bankT('labels.search')}
          value={search}
          icon={Search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPageNumber(1);
          }}
          placeholder={bankT('labels.searchByChequeNumberCustomerOrBank')}
        />

        <NormalSelect
          label={bankT('labels.status')}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPageNumber(1);
          }}
          options={statusOptions}
        />

        <NormalSelect
          label={bankT('labels.transactionType')}
          value={transactionType}
          onChange={(event) => {
            setTransactionType(event.target.value);
            setPageNumber(1);
          }}
          options={transactionTypeOptions}
        />
      </div>

      <Table
        columns={columns}
        data={pagination.items}
        loading={isLoading}
        onRowClick={(row) => navigate(`/cheques/${row.chequeID}`)}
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
    </div>
  );
};
export default ChequesPage;
