import {
  masterDataT,
  masterDataLabel,
  masterDataName,
} from '../../master-data-i18n.js';
import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import Table from '../../../../shared/ui/table';
const StatusBadge = ({ statusName }) => {
  useMasterDataTranslation('masterData');
  const normalized = String(statusName || '')
    .trim()
    .toLowerCase();
  let color = 'bg-gray-100 text-gray-700';
  if (normalized.startsWith('deactiv') || normalized.includes('inactiv')) {
    color = 'bg-red-100 text-red-700';
  } else if (normalized.startsWith('activ') || normalized === 'active') {
    color = 'bg-emerald-100 text-emerald-700';
  } else if (normalized === 'hold') {
    color = 'bg-amber-100 text-amber-700';
  }
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${color}`}>
      {masterDataLabel(statusName) || masterDataT('masterData:labels.unknown')}
    </span>
  );
};
const columns = [
  {
    get header() {
      return masterDataT('masterData:labels.code');
    },
    key: 'customerID',
  },
  {
    get header() {
      return masterDataT('masterData:labels.customerName');
    },
    key: 'clientName',
    type: 'custom',
    render: (row) => masterDataName(row, 'clientName'),
  },
  {
    get header() {
      return masterDataT('masterData:labels.customerType');
    },
    key: 'clientType',
  },
  {
    get header() {
      return masterDataT('masterData:labels.category');
    },
    key: 'clientCategory',
  },
  {
    get header() {
      return masterDataT('masterData:labels.reimbursementDays');
    },
    key: 'reimbursementDueDays',
  },
  {
    get header() {
      return masterDataT('masterData:labels.status');
    },
    key: 'status',
    type: 'custom',
    render: (row) => <StatusBadge statusName={row.status} />,
  },
];
const CustomerTable = ({ data }) => {
  useMasterDataTranslation('masterData');
  const navigate = useNavigate();
  return (
    <Table
      columns={columns}
      data={data}
      onRowClick={(row) => navigate(`/customers/${row.customerID}`)}
    />
  );
};
export default CustomerTable;
