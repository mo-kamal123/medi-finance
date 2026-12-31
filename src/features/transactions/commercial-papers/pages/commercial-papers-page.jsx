import {
  transactionsT,
  transactionName,
  transactionLabel,
} from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import PageHeading from '../../../../shared/ui/page-heading';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck, Eye, Plus } from 'lucide-react';
import FormInput from '../../../../shared/ui/input';
import Pagination from '../../../../shared/ui/pagination';
import Table from '../../../../shared/ui/table';
import {
  matchesSearch,
  paginateItems,
} from '../../../../shared/utils/list-utils';
import { formatDate, formatNumber } from '../../../../shared/utils/formatters';
import { useCommercialPapers } from '../hooks/commercial-papers.queries';
import { useDeleteCommercialPaper } from '../hooks/commercial-papers.mutations';
const PAGE_CONFIG = {
  get RECEIVABLE() {
    return {
      get title() {
        return transactionsT('transactions:labels.notesReceivable');
      },
      get addLabel() {
        return transactionsT('transactions:labels.addNoteReceivable');
      },
      newPath: '/commercial-papers/receivable/new',
      get typeLabel() {
        return transactionsT('transactions:labels.receipt');
      },
      typeClasses: 'bg-green-100 text-green-700',
    };
  },
  get PAYABLE() {
    return {
      get title() {
        return transactionsT('transactions:labels.notesPayable');
      },
      get addLabel() {
        return transactionsT('transactions:labels.addNotePayable');
      },
      newPath: '/commercial-papers/payable/new',
      get typeLabel() {
        return transactionsT('transactions:labels.payment');
      },
      typeClasses: 'bg-orange-100 text-orange-700',
    };
  },
};
const locationLabels = {
  get IN_HOUSE() {
    return transactionsT('transactions:labels.inTreasury');
  },
  get COLLECTED() {
    return transactionsT('transactions:labels.collected');
  },
};
const CommercialPapersPage = ({ paperType }) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  useDeleteCommercialPaper();
  const [search, setSearch] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { data = [], isLoading } = useCommercialPapers({
    paperType,
    ...(search
      ? {
          search,
        }
      : {}),
  });
  const pageConfig = PAGE_CONFIG[paperType] || PAGE_CONFIG.RECEIVABLE;
  const filteredPapers = useMemo(
    () =>
      data.filter((paper) =>
        matchesSearch(
          paper,
          [
            'paperNumber',
            'noteTypeNameAr',
            'partyName',
            'statusNameAr',
            'location',
          ],
          search
        )
      ),
    [data, search]
  );
  const pagination = useMemo(
    () => paginateItems(filteredPapers, pageNumber, pageSize),
    [filteredPapers, pageNumber, pageSize]
  );
  const columns = [
    {
      header: transactionT('labels.noteNumber'),
      key: 'paperNumber',
    },
    {
      header: transactionT('labels.paperType'),
      key: 'noteTypeNameAr',
      type: 'custom',
      render: (row) =>
        transactionLabel(transactionName(row, 'noteTypeName') || '-'),
    },
    {
      header: transactionT('labels.classification'),
      key: 'paperType',
      type: 'custom',
      render: () => (
        <span className={`px-2 py-1 rounded text-xs ${pageConfig.typeClasses}`}>
          {pageConfig.typeLabel}
        </span>
      ),
    },
    {
      header: transactionT('labels.party'),
      key: 'partyName',
    },
    {
      header: transactionT('labels.value'),
      key: 'amount',
    },
    {
      header: transactionT('labels.issueDate'),
      key: 'issueDate',
      type: 'custom',
      render: (row) => formatDate(row.issueDate),
    },
    {
      header: transactionT('labels.dueDate'),
      key: 'maturityDate',
      type: 'custom',
      render: (row) => formatDate(row.maturityDate),
    },
    {
      header: transactionT('labels.status'),
      key: 'statusNameAr',
      type: 'custom',
      render: (row) =>
        transactionLabel(transactionName(row, 'statusName') || '-'),
    },
    {
      header: transactionT('labels.location'),
      key: 'location',
      type: 'custom',
      render: (row) => locationLabels[row.location] || row.location,
    },
    {
      header: transactionT('labels.daysRemaining'),
      key: 'daysToMaturity',
      type: 'custom',
      render: (row) => (
        <span
          className={row.daysToMaturity < 0 ? 'text-red-500' : 'text-green-600'}
        >
          {formatNumber(row.daysToMaturity, {
            useGrouping: false,
          })}
        </span>
      ),
    },
    {
      header: transactionT('labels.actions55'),
      key: 'actions',
      type: 'custom',
      render: (row) => (
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => navigate(`/commercial-papers/${row.paperID}`)}
            className="text-gray-500"
          >
            <Eye size={18} />
          </button>

          {/* <button
              onClick={() => navigate(`/commercial-papers/edit/${row.paperID}`)}
              className="text-green-600"
             >
              <Pencil size={18} />
             </button>
              <button
              onClick={() => deleteItem(row.paperID)}
              className="text-red-600"
             >
              <Trash2 size={18} />
             </button> */}
        </div>
      ),
    },
  ];
  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between">
        <PageHeading icon={<FileCheck size={20} />}>
          <h1 className="text-xl font-bold">{pageConfig.title}</h1>
        </PageHeading>
        <button
          onClick={() => navigate(pageConfig.newPath)}
          className="bg-primary text-white px-4 py-2 flex justify-between items-center gap-3 rounded"
        >
          <Plus size={16} /> {pageConfig.addLabel}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <FormInput
          label={transactionT('labels.search')}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPageNumber(1);
          }}
          placeholder={transactionT('labels.searchByNoteNumberOrParty')}
        />
      </div>

      <Table
        columns={columns}
        data={pagination.items}
        loading={isLoading}
        onRowClick={(row) => navigate(`/commercial-papers/${row.paperID}`)}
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
export default CommercialPapersPage;
