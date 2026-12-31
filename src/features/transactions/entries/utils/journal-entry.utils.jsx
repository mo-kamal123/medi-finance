import {
  transactionsT,
  transactionName,
  transactionLabel,
} from '../../transactions-i18n.js';
import { buildTree } from '../../../accounting/tree/utils/buildTree';
import {
  formatCurrency,
  formatDate,
} from '../../../../shared/utils/formatters';
import JournalEntryActions from '../components/journal-entry-actions';

// Historical display labels only. Editable type choices come from the API.
export const JOURNAL_TYPES = [
  {
    value: 'DailyEntry',
    get label() {
      return transactionsT('transactions:labels.dailyEntry');
    },
  },
  {
    value: 'ManualEntry',
    get label() {
      return transactionsT('transactions:labels.adjustmentEntry');
    },
  },
  {
    value: 'ClosingEntry',
    get label() {
      return transactionsT('transactions:labels.closingEntry');
    },
  },
];
export const entriesCols = [
  {
    get header() {
      return transactionsT('transactions:labels.entryNumber');
    },
    key: 'journalEntryNumber',
  },
  {
    get header() {
      return transactionsT('transactions:labels.debit');
    },
    key: 'totalDebit',
    type: 'custom',
    render: (row) => (
      <span className="font-medium text-green-600">
        {formatCurrency(row.totalDebit)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.credit');
    },
    key: 'totalCredit',
    type: 'custom',
    render: (row) => (
      <span className="font-medium text-red-600">
        {formatCurrency(row.totalCredit)}
      </span>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.date');
    },
    key: 'entryDate',
    type: 'custom',
    render: (row) => formatDate(row.entryDate),
  },
  {
    get header() {
      return transactionsT('transactions:labels.type');
    },
    key: 'journalType',
    type: 'custom',
    render: (row) => getJournalTypeLabel(row.journalType),
  },
  {
    get header() {
      return transactionsT('transactions:labels.financialPeriod');
    },
    key: 'financialPeriodNameAr',
    type: 'custom',
    render: (row) => transactionName(row, 'financialPeriodName') || '-',
  },
  {
    get header() {
      return transactionsT('transactions:labels.status');
    },
    key: 'statusName',
    type: 'custom',
    render: (row) => {
      const statusMeta = getJournalEntryStatusMeta(row);
      return (
        <span
          className={`rounded-full px-2 py-1 text-xs ${statusMeta.badgeClass}`}
        >
          {statusMeta.label}
        </span>
      );
    },
  },
  {
    get header() {
      return transactionsT('transactions:labels.actions55');
    },
    key: 'actions',
    type: 'custom',
    render: (row) => <JournalEntryActions entry={row} />,
  },
];
export const getJournalTypeLabel = (value) =>
  JOURNAL_TYPES.find((type) => type.value === value)?.label || value || '-';
export const toDateInputValue = (value) => {
  if (!value) return '';
  return String(value).split('T')[0];
};
export const toApiDateTime = (value) => {
  const dateValue = toDateInputValue(value);
  return dateValue ? `${dateValue}T00:00:00` : null;
};
export const getJournalEntryDescription = (entry = {}) =>
  entry.description || entry.descriptionAr || '-';
export const isJournalEntryPosted = (entry = {}) =>
  entry.isPosted === true ||
  Number(entry.statusID) === 1 ||
  entry.statusName === 'مرحل' ||
  entry.statusName === 'Posted' ||
  entry.status === 'Posted';
export const isJournalEntryReversed = (entry = {}) =>
  entry.isReversed === true ||
  Number(entry.statusID) === 3 ||
  String(entry.statusName || entry.status || '')
    .toLowerCase()
    .includes('reverse') ||
  String(entry.statusName || '').includes('معكوس');
export const getJournalEntryStatusMeta = (entry = {}) => {
  const statusName = entry.statusName || entry.status || '-';
  const normalizedStatus = String(statusName).trim().toLowerCase();
  if (normalizedStatus.includes('مسود') || normalizedStatus === 'draft') {
    return {
      badgeClass: 'bg-gray-100 text-gray-700 main-font',
      get label() {
        return transactionLabel(statusName);
      },
    };
  }
  if (isJournalEntryReversed(entry)) {
    return {
      badgeClass: 'bg-red-100 text-red-700 main-font',
      get label() {
        return transactionLabel(statusName);
      },
    };
  }
  if (isJournalEntryPosted(entry)) {
    return {
      badgeClass: 'bg-green-100 text-green-700 main-font',
      get label() {
        return transactionLabel(statusName);
      },
    };
  }
  return {
    badgeClass: 'bg-yellow-100 text-yellow-700 main-font',
    get label() {
      return transactionLabel(statusName);
    },
  };
};
const toApiNumber = (value, defaultValue = 0) => {
  if (value === '' || value === null || value === undefined)
    return defaultValue;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? defaultValue : parsed;
};
const toNullableApiNumber = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed === 0) return null;
  return parsed;
};
export const journalEntryInputClass =
  'w-full rounded-lg border border-gray-200 px-3 py-2 transition hover:border-primary/40 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500';
export const journalEntryFlexInputClass =
  'min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 transition hover:border-primary/40 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500';
export const normalizeTreeCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
};
const getFinalNodes = (nodes = []) => {
  let finalNodes = [];
  nodes.forEach((node) => {
    if (node.isFinal) finalNodes.push(node);
    if (node.children?.length) {
      finalNodes = finalNodes.concat(getFinalNodes(node.children));
    }
  });
  return finalNodes;
};
const isNestedTree = (nodes = []) =>
  nodes.some((node) => Array.isArray(node.children));
const resolveTreeRoots = (collection, { idKey, parentKey, sortKey }) => {
  const roots = normalizeTreeCollection(collection);
  if (!roots.length) return [];
  if (isNestedTree(roots)) {
    return roots;
  }
  return buildTree(roots, {
    idKey,
    parentKey,
    sortKey,
  });
};
export const buildAccountOptions = (accountsTree = []) => {
  const treeData = resolveTreeRoots(accountsTree, {
    idKey: 'id',
    parentKey: 'parentID',
    sortKey: 'accountCode',
  });
  const seen = new Set();
  return getFinalNodes(treeData)
    .map((account) => {
      const accountId = account.accountID ?? account.id;
      if (accountId === undefined || accountId === null || accountId === '') {
        return null;
      }
      const value = String(accountId);
      if (seen.has(value)) return null;
      seen.add(value);
      return {
        value,
        get label() {
          return `${account.accountCode || ''} - ${transactionName(account, 'name') || account.nameEn || ''}`;
        },
      };
    })
    .filter(Boolean);
};
export const buildCostCenterOptions = (costTree = []) => {
  const treeData = resolveTreeRoots(costTree, {
    idKey: 'id',
    parentKey: 'parentID',
    sortKey: 'ccCode',
  });
  const seen = new Set();
  return getFinalNodes(treeData)
    .map((center) => {
      const centerId = center.costCenterID ?? center.id;
      if (centerId === undefined || centerId === null || centerId === '') {
        return null;
      }
      const value = String(centerId);
      if (seen.has(value)) return null;
      seen.add(value);
      return {
        value,
        get label() {
          return `${center.costCenterCode || center.ccCode || ''} - ${transactionName(center, 'name') || center.nameEn || ''}`;
        },
      };
    })
    .filter(Boolean);
};
export const withCurrentOption = (options, value, label) => {
  if (!value) return options;
  const stringValue = String(value);
  if (options.some((option) => option.value === stringValue)) {
    return options;
  }
  return [
    {
      value: stringValue,
      get label() {
        return label || stringValue;
      },
    },
    ...options,
  ];
};
export const buildPartyOptions = (
  parties = [],
  { idKey, nameArKey, nameEnKey }
) => {
  const list = normalizeTreeCollection(parties);
  return list
    .map((party) => {
      const partyId = party[idKey] ?? party.id;
      if (partyId === undefined || partyId === null || partyId === '') {
        return null;
      }
      return {
        value: String(partyId),
        get label() {
          return transactionName({
            nameAr: party[nameArKey],
            nameEn: party[nameEnKey],
          });
        },
      };
    })
    .filter(Boolean);
};
export const buildJournalEntryPayload = (
  formData,
  { isCreate = false } = {}
) => {
  const payload = {
    entryDate: toApiDateTime(formData.entryDate),
    journalType: formData.journalType,
    description: formData.description || '',
    referenceNumber: formData.referenceNumber || '',
    statusID: toApiNumber(formData.statusID),
    currencyID: toApiNumber(formData.currencyID),
    exchangeRate: toApiNumber(formData.exchangeRate, 1),
    details: formData.details.map((detail) => ({
      ...(detail.journalEntryDetailID
        ? {
            journalEntryDetailID: Number(detail.journalEntryDetailID),
          }
        : {}),
      accountID: toApiNumber(detail.accountID),
      costCenterID: toApiNumber(detail.costCenterID),
      debitAmount: toApiNumber(detail.debitAmount),
      creditAmount: toApiNumber(detail.creditAmount),
      description: detail.description || '',
      recordDate: toApiDateTime(detail.recordDate || formData.entryDate),
      documentNumber: detail.documentNumber || '',
      customerID: toNullableApiNumber(detail.customerID),
      customerPolicyID: detail.customerID
        ? toNullableApiNumber(detail.customerPolicyID)
        : null,
      supplierID: toNullableApiNumber(detail.supplierID),
    })),
  };
  if (isCreate) {
    payload.sourceType = 'Manual';
    payload.sourceId = 1;
  }
  return payload;
};
const extractJournalEntries = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};
export const normalizeJournalEntriesResponse = (response) => {
  const items = extractJournalEntries(response);
  const pageSize = response?.pageSize ?? 10;
  const pageNumber = response?.pageNumber ?? 1;
  const totalCount =
    response?.totalCount ??
    response?.total ??
    response?.totalItems ??
    items.length;
  const totalPages =
    response?.totalPages ??
    Math.max(1, Math.ceil(totalCount / (pageSize || 1)));
  return {
    items,
    totalCount,
    totalPages,
    pageNumber,
    pageSize,
  };
};
