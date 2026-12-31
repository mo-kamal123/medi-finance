import {
  transactionsT,
  transactionName,
  transactionLabel,
} from '../../../transactions-i18n.js';
// Table column factories for the invoice list pages.

import { Eye, Trash2 } from 'lucide-react';
import ReturnBatchButton from '../../../../master-data/batches/components/return-batch-button';
import { formatDate } from '../../../../../shared/utils/formatters';
import { formatCurrency } from './format-currency';
import { getStatusStyle } from './status-style';

// Standard invoice page (customers / suppliers)
export const buildStandardPageColumns = ({
  partyNameKey,
  partyLabel,
  navigate,
  setDeleteTarget,
}) => [
  {
    get header() {
      return transactionsT('transactions:labels.invoiceNumber');
    },
    key: 'invoiceNumber',
  },
  {
    get header() {
      return partyLabel;
    },
    key: partyNameKey,
    type: 'custom',
    render: (row) =>
      transactionName(row, partyNameKey.replace(/Ar$/, '')) || '-',
  },
  {
    get header() {
      return transactionsT('transactions:labels.invoiceType');
    },
    key: 'invoiceTypeNameAr',
    type: 'custom',
    render: (row) =>
      transactionLabel(transactionName(row, 'invoiceTypeName') || '-'),
  },
  {
    get header() {
      return transactionsT('transactions:labels.invoiceDate');
    },
    key: 'invoiceDate',
    type: 'custom',
    render: (row) => formatDate(row.invoiceDate),
  },
  {
    get header() {
      return transactionsT('transactions:labels.total');
    },
    key: 'totalAmount',
    type: 'custom',
    render: (row) => formatCurrency(row.totalAmount),
  },
  {
    get header() {
      return transactionsT('transactions:labels.net');
    },
    key: 'netAmount',
    type: 'custom',
    render: (row) => (
      <span className="font-semibold text-primary">
        {formatCurrency(row.netAmount)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.paid');
    },
    key: 'paidAmount',
    type: 'custom',
    render: (row) => (
      <span className="font-semibold text-green-600">
        {formatCurrency(row.paidAmount ?? 0)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.remaining');
    },
    key: 'remainingAmount',
    type: 'custom',
    render: (row) => (
      <span className="font-semibold text-red-600">
        {formatCurrency(row.remainingAmount ?? 0)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.status');
    },
    key: 'status',
    type: 'custom',
    render: (row) => (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusStyle(row.status)}`}
      >
        {transactionLabel(row.status)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.actions55');
    },
    key: 'actions',
    type: 'custom',
    render: (row) => (
      <div className="flex items-center gap-3 justify-center">
        <button
          onClick={() => navigate(`/invoices/${row.invoiceID}`)}
          className="text-gray-500 hover:text-blue-800"
          title={transactionsT('transactions:labels.view')}
        >
          <Eye size={18} />
        </button>
        {setDeleteTarget ? (
          <button
            onClick={() => setDeleteTarget(row)}
            className="text-red-600 hover:text-red-800"
            title={transactionsT('transactions:labels.delete')}
          >
            <Trash2 size={18} />
          </button>
        ) : null}
      </div>
    ),
  },
];

// ---------------------------------------------------------------------------
// Batch invoice page
// ---------------------------------------------------------------------------

const getBatchNumber = (row) => {
  if (row.batchNumber) return row.batchNumber;
  if (row.invoiceNumber?.startsWith('INV-BATCH-')) {
    return row.invoiceNumber.replace('INV-BATCH-', '');
  }
  return '';
};

/**
 * Build the column set for the batch invoice list page.
 *
 * @param {Object}   options
 * @param {Function} options.navigate  React Router navigate callback.
 */
export const buildBatchPageColumns = ({ navigate }) => [
  {
    get header() {
      return transactionsT('transactions:labels.invoiceNumber');
    },
    key: 'invoiceNumber',
  },
  {
    get header() {
      return transactionsT('transactions:labels.batchNumber');
    },
    key: 'batchNumber',
    type: 'custom',
    render: (row) => getBatchNumber(row) || '-',
  },
  {
    get header() {
      return transactionsT('transactions:labels.supplier');
    },
    key: 'supplierNameAr',
    type: 'custom',
    render: (row) =>
      transactionName(row, 'supplierName') ||
      transactionName(row, 'customerName') ||
      '-',
  },
  {
    get header() {
      return transactionsT('transactions:labels.invoiceDate');
    },
    key: 'invoiceDate',
    type: 'custom',
    render: (row) => formatDate(row.invoiceDate),
  },
  {
    get header() {
      return transactionsT('transactions:labels.total');
    },
    key: 'totalAmount',
    type: 'custom',
    render: (row) => formatCurrency(row.totalAmount),
  },
  {
    get header() {
      return transactionsT('transactions:labels.discount438');
    },
    key: 'discount',
    type: 'custom',
    render: (row) => (
      <span className="text-red-500">
        {formatCurrency((row.totalAmount || 0) - (row.netAmount || 0))}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.net');
    },
    key: 'netAmount',
    type: 'custom',
    render: (row) => (
      <span className="font-semibold text-primary">
        {formatCurrency(row.netAmount)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.paid');
    },
    key: 'paidAmount',
    type: 'custom',
    render: (row) => (
      <span className="font-semibold text-green-600">
        {formatCurrency(row.paidAmount ?? 0)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.remaining');
    },
    key: 'remainingAmount',
    type: 'custom',
    render: (row) => (
      <span className="font-semibold text-red-600">
        {formatCurrency(row.remainingAmount ?? 0)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.status');
    },
    key: 'status',
    type: 'custom',
    render: (row) => (
      <span
        className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusStyle(row.status)}`}
      >
        {transactionLabel(row.status)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.actions55');
    },
    key: 'actions',
    type: 'custom',
    render: (row) => (
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => navigate(`/invoices/${row.invoiceID}`)}
          className="text-gray-500 hover:text-blue-800"
          title={transactionsT('transactions:labels.view')}
        >
          <Eye size={18} />
        </button>
        <ReturnBatchButton
          batchNumber={getBatchNumber(row)}
          statusID={row.batchStatusID ?? row.batchStatusId}
          iconOnly
          className="text-primary hover:bg-primary/10"
        />
      </div>
    ),
  },
];
