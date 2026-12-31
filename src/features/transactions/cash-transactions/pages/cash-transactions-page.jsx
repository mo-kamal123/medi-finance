import { transactionName, transactionLabel } from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import KpiCard from '../../../../shared/ui/kpi-card';
import PageHeading from '../../../../shared/ui/page-heading';
import { useState } from 'react';
import { Eye, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import FormInput from '../../../../shared/ui/input';
import Pagination from '../../../../shared/ui/pagination';
import Table from '../../../../shared/ui/table';
import {
  formatDate,
  formatCurrency,
} from '../../../../shared/utils/formatters';
import {
  useCashTransactions,
  useCashTransactionsBalance,
} from '../hooks/cash-transactions.queries';
import { useDeleteCashTransaction } from '../hooks/cash-transactions.mutations';
const CashTransactionsPage = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    transactionNumber: '',
    transactionType: '',
    status: '',
    pageNumber: 1,
    pageSize: 10,
    sortBy: 'EntryDate',
    sortDirection: 'DESC',
  });
  const { data, isLoading } = useCashTransactions(filters);
  const { data: balance } = useCashTransactionsBalance();
  const deleteMutation = useDeleteCashTransaction();
  const items = data?.items || [];
  const totalCount =
    Number(items[0]?.totalCount) > 0
      ? Number(items[0].totalCount)
      : items.length;
  const totalPages = Math.max(
    Math.ceil(totalCount / (filters.pageSize || 10)),
    1
  );
  const columns = [
    {
      header: transactionT('labels.transactionNumber'),
      key: 'journalEntryNumber',
    },
    {
      header: transactionT('labels.date'),
      key: 'entryDate',
      type: 'custom',
      render: (row) => formatDate(row.entryDate),
    },
    {
      header: transactionT('labels.type'),
      key: 'transactionType',
    },
    {
      header: transactionT('labels.description'),
      key: 'descriptionAr',
    },
    {
      header: transactionT('labels.reference'),
      key: 'referenceNumber',
    },
    {
      header: transactionT('labels.value'),
      key: 'amount',
    },
    {
      header: transactionT('labels.offsetAccount'),
      key: 'oppositeAccountNameAr',
      type: 'custom',
      render: (row) =>
        transactionLabel(transactionName(row, 'oppositeAccountName') || '-'),
    },
    {
      header: transactionT('labels.status'),
      key: 'status',
    },
    {
      header: transactionT('labels.actions55'),
      key: 'actions',
      type: 'custom',
      render: (row) => (
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/cash-transactions/${row.journalEntryID}`)}
            className="text-gray-500 hover:text-blue-800"
          >
            <Eye size={18} />
          </button>
          <button
            onClick={() => navigate(`/cash-transactions/${row.journalEntryID}`)}
            className="text-green-600 hover:text-green-800"
          >
            <Pencil size={18} />
          </button>
          <button
            onClick={() =>
              deleteMutation.mutate({
                id: row.journalEntryID,
                reason: 'Deleted from UI',
              })
            }
            className="text-red-600 hover:text-red-800"
          >
            <Trash2 size={18} />
          </button>
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <PageHeading icon={<Wallet size={20} />}>
            <h1 className="text-2xl font-bold">
              {transactionT('labels.cashTransactions')}
            </h1>
            <p className="text-sm text-gray-600">
              {transactionT('labels.manageCashDepositsAndWithdrawals')}
            </p>
          </PageHeading>
        </div>
        <button
          onClick={() => navigate('/cash-transactions/new')}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90"
        >
          <Plus size={16} /> {transactionT('labels.addCashTransaction')}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label={transactionT('labels.totalDeposits')}
          value={formatCurrency(balance?.totalDeposits ?? 0)}
          icon={Wallet}
          tone="text-green-600"
        />
        <KpiCard
          label={transactionT('labels.totalWithdrawals')}
          value={formatCurrency(balance?.totalWithdrawals ?? 0)}
          icon={Wallet}
          tone="text-red-600"
        />
        <KpiCard
          label={transactionT('labels.balance')}
          value={formatCurrency(balance?.balance ?? 0)}
          icon={Wallet}
          tone={(balance?.balance ?? 0) >= 0 ? 'text-primary' : 'text-red-600'}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-3">
        <FormInput
          label={transactionT('labels.searchByTransactionNumber')}
          value={filters.transactionNumber}
          onChange={(event) =>
            setFilters((prev) => ({
              ...prev,
              transactionNumber: event.target.value,
              pageNumber: 1,
            }))
          }
          placeholder="CASH-DEP..."
        />
        <FormInput
          as="select"
          label={transactionT('labels.transactionType')}
          value={filters.transactionType}
          onChange={(event) =>
            setFilters((prev) => ({
              ...prev,
              transactionType: event.target.value,
              pageNumber: 1,
            }))
          }
        >
          <option value="">{transactionT('labels.all')}</option>
          <option value="Deposit">{transactionT('labels.deposit')}</option>
          <option value="Withdrawal">
            {transactionT('labels.withdrawal')}
          </option>
        </FormInput>
        <FormInput
          as="select"
          label={transactionT('labels.status')}
          value={transactionLabel(filters.status)}
          onChange={(event) =>
            setFilters((prev) => ({
              ...prev,
              status: event.target.value,
              pageNumber: 1,
            }))
          }
        >
          <option value="">{transactionT('labels.all')}</option>
          <option value="Draft">Draft</option>
          <option value="Posted">Posted</option>
        </FormInput>
      </div>

      <Table
        columns={columns}
        data={items}
        loading={isLoading}
        onRowClick={(row) =>
          navigate(`/cash-transactions/${row.journalEntryID}`)
        }
      />

      <Pagination
        currentPage={filters.pageNumber}
        totalPages={totalPages}
        pageSize={filters.pageSize}
        onPageChange={(page) =>
          setFilters((prev) => ({
            ...prev,
            pageNumber: page,
          }))
        }
        onPageSizeChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            pageSize: value,
            pageNumber: 1,
          }))
        }
      />
    </div>
  );
};
export default CashTransactionsPage;
