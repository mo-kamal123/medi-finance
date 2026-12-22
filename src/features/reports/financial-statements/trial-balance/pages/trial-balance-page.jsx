import Breadcrumb from '../../../../../shared/ui/breadcrumb';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronDown,
  Loader2,
  RefreshCw,
  Download,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import ReportFilters from '../../../general-accounts/report-filters';
import {
  generalAccountReports,
  getInitialReportFilters,
  resolveReport,
  buildReportRequest,
  validateReportFilters,
} from '../../../general-accounts/report-catalog';
import FormInput from '../../../../../shared/ui/input';
import ResetFiltersButton from '../../../../../shared/ui/reset-filters-button';
import { formatCurrency } from '../../../../../shared/utils/report-formatters';
import { useTrialBalanceRoots } from '../hooks/trial-balance.queries';
import {
  getTrialBalanceChildren,
  getDetailedTrialBalanceChildren,
} from '../api/trial-balance.api';
import {
  normalizeDetailedNodes,
  trialBalanceNodeKey,
} from '../utils/detailed-trial-balance.js';
import { useTrialBalanceExport } from '../hooks/use-trial-balance-export';
import {
  hasLevelFilters,
  buildLevelTree,
} from '../utils/trial-balance-filters.js';
import { toast } from '../../../../../shared/lib/toast';

const amountColumns = [
  {
    key: 'openingDebit',
    label: 'رصيد مدين أول المدة',
    tone: 'text-emerald-700',
    totalKey: 'totalOpeningDebit',
  },
  {
    key: 'openingCredit',
    label: 'رصيد دائن أول المدة',
    tone: 'text-red-700',
    totalKey: 'totalOpeningCredit',
  },
  {
    key: 'periodDebit',
    label: 'مدين',
    tone: 'text-emerald-700',
    totalKey: 'totalPeriodDebit',
  },
  {
    key: 'periodCredit',
    label: 'دائن',
    tone: 'text-red-700',
    totalKey: 'totalPeriodCredit',
  },
  {
    key: 'balance',
    label: 'الرصيد',
    tone: 'text-gray-900',
    totalKey: 'totalBalance',
  },
  {
    key: 'closingDebit',
    label: 'رصيد نهائي مدين',
    tone: 'text-emerald-700',
    totalKey: 'totalClosingDebit',
  },
  {
    key: 'closingCredit',
    label: 'رصيد نهائي دائن',
    tone: 'text-red-700',
    totalKey: 'totalClosingCredit',
  },
];

const displayAmount = (value) => (value == null ? '—' : formatCurrency(value));

const initialFilters = {
  fromDate: '',
  toDate: '',
  financialPeriodId: '',
  fromLevel: '',
  toLevel: '',
};

const attachChildren = (nodes, cache) =>
  nodes.map((node) => ({
    ...node,
    children: attachChildren(
      cache[trialBalanceNodeKey(node)] ?? node.children ?? [],
      cache
    ),
  }));

const TrialBalanceRow = ({
  node,
  level = 0,
  expandedNodes,
  loadingNodes,
  onToggle,
}) => {
  const id = trialBalanceNodeKey(node);
  const isExpanded = expandedNodes[id];
  const isLoading = loadingNodes[id];
  const hasChildren = node.hasChildren || Boolean(node.children?.length);
  const children = node.children ?? [];

  return (
    <>
      <tr
        className={`border-b border-gray-100 transition-colors ${
          level === 0
            ? 'bg-primary/[0.02]'
            : level === 1
              ? 'bg-white'
              : 'bg-gray-50/30'
        } ${hasChildren ? 'cursor-pointer hover:bg-primary/5' : 'hover:bg-gray-50/50'}`}
        onClick={() => hasChildren && onToggle(node)}
      >
        <td
          className="px-4 py-3.5"
          style={{ paddingRight: `${level * 28 + 12}px` }}
        >
          <div className="flex items-center gap-2">
            {hasChildren ? (
              <span className="w-5 h-5 flex items-center justify-center shrink-0 rounded bg-gray-100">
                {isLoading ? (
                  <Loader2 size={13} className="animate-spin text-primary" />
                ) : isExpanded ? (
                  <ChevronDown size={13} className="text-gray-500" />
                ) : (
                  <ChevronLeft size={13} className="text-gray-500" />
                )}
              </span>
            ) : (
              <span className="w-5 h-5 shrink-0 rounded bg-gray-50 flex items-center justify-center" />
            )}
            <span
              className={`font-mono shrink-0 min-w-16 ${
                level === 0
                  ? 'text-sm font-bold text-gray-600'
                  : 'text-xs text-gray-500'
              }`}
            >
              {node.accountCode}
            </span>
            <span
              className={`truncate ${
                level === 0
                  ? 'text-sm font-bold text-gray-900'
                  : 'text-sm text-gray-700'
              }`}
            >
              {node.accountNameAr || node.accountNameEn}
            </span>
          </div>
        </td>
        {amountColumns.map((column) => (
          <td
            key={column.key}
            className={`px-4 py-3.5 text-sm font-semibold text-left whitespace-nowrap ${column.tone}`}
            dir="ltr"
          >
            {displayAmount(node[column.key])}
          </td>
        ))}
      </tr>
      {hasChildren && isExpanded && children.length === 0 && !isLoading && (
        <tr className="border-b border-gray-100 bg-gray-50/30">
          <td
            colSpan={amountColumns.length + 1}
            className="px-4 py-3 text-sm text-gray-500"
            style={{ paddingRight: `${(level + 1) * 28 + 12}px` }}
          >
            لا توجد بيانات فرعية لعرضها
          </td>
        </tr>
      )}
      {hasChildren && isExpanded && children.length > 0 && (
        <>
          {children.map((child) => (
            <TrialBalanceRow
              key={trialBalanceNodeKey(child)}
              node={child}
              level={level + 1}
              expandedNodes={expandedNodes}
              loadingNodes={loadingNodes}
              onToggle={onToggle}
            />
          ))}
        </>
      )}
    </>
  );
};

const TrialBalanceReport = ({ searchParams, detailed }) => {
  const report = generalAccountReports.find(
    (item) =>
      item.id === (detailed ? 'detailed-trial-balance' : 'trial-balance')
  );
  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    ...getInitialReportFilters(
      report,
      new Date(),
      Object.fromEntries(searchParams)
    ),
  }));
  const activeReport = resolveReport(report, filters);
  const requestParams = buildReportRequest(report, filters).params;
  const isLevelFiltered = hasLevelFilters(filters);

  const {
    data: rootsResponse,
    isLoading,
    error,
    refetch,
  } = useTrialBalanceRoots(requestParams);
  const { handleExport, isExporting } = useTrialBalanceExport();

  const roots = useMemo(() => rootsResponse?.accounts ?? [], [rootsResponse]);
  // Only show totals supplied for these exact fields. Aggregated movement
  // totals have different semantics and must not replace period amounts.
  const hasTotals = amountColumns.some(
    ({ totalKey }) => rootsResponse?.[totalKey] != null
  );

  const [expandedNodes, setExpandedNodes] = useState({});
  const [loadingNodes, setLoadingNodes] = useState({});
  const [childrenCache, setChildrenCache] = useState({});
  const pendingRef = useRef({});
  const filterVersionRef = useRef(0);

  const updateFilters = (nextFilters) => {
    const validation = validateReportFilters(report, nextFilters);
    if (validation) {
      toast.error(validation);
      return;
    }
    filterVersionRef.current += 1;
    pendingRef.current = {};
    setExpandedNodes({});
    setLoadingNodes({});
    setChildrenCache({});
    setFilters(nextFilters);
  };

  const treeData = useMemo(() => {
    const accounts = isLevelFiltered ? buildLevelTree(roots) : roots;
    if (detailed) {
      return attachChildren(normalizeDetailedNodes(accounts), childrenCache);
    }
    return isLevelFiltered ? accounts : attachChildren(accounts, childrenCache);
  }, [roots, childrenCache, isLevelFiltered, detailed]);

  const handleToggle = useCallback(
    async (node) => {
      const id = trialBalanceNodeKey(node);
      if (expandedNodes[id]) {
        setExpandedNodes((prev) => ({ ...prev, [id]: false }));
        return;
      }
      if (
        (!detailed && isLevelFiltered) ||
        childrenCache[id] ||
        node.children?.length
      ) {
        setExpandedNodes((prev) => ({ ...prev, [id]: true }));
        return;
      }
      if (!node.hasChildren) return;
      if (pendingRef.current[id]) return;

      pendingRef.current[id] = true;
      const filterVersion = filterVersionRef.current;
      setLoadingNodes((prev) => ({ ...prev, [id]: true }));
      try {
        const data = detailed
          ? await getDetailedTrialBalanceChildren(node, requestParams)
          : await getTrialBalanceChildren(node.accountID, requestParams);
        if (filterVersion !== filterVersionRef.current) return;
        setChildrenCache((prev) => ({ ...prev, [id]: data }));
        setExpandedNodes((prev) => ({ ...prev, [id]: true }));
      } catch (error) {
        if (filterVersion === filterVersionRef.current)
          toast.error(
            error.response?.data?.message ||
              (detailed
                ? 'تعذر تحميل تفاصيل الحساب أو العميل'
                : 'تعذر تحميل الحسابات الفرعية')
          );
      } finally {
        if (filterVersion === filterVersionRef.current) {
          setLoadingNodes((prev) => ({ ...prev, [id]: false }));
          delete pendingRef.current[id];
        }
      }
    },
    [expandedNodes, requestParams, isLevelFiltered, childrenCache, detailed]
  );

  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          { label: 'التقارير' },
          { label: 'الحسابات العامة' },
          { label: report.title },
        ]}
      />
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{report.title}</h1>
            <p className="mt-1 text-sm text-gray-600">
              {detailed
                ? 'عرض أرصدة الحسابات وتفاصيل العملاء خلال الفترة'
                : 'عرض أرصدة الحسابات خلال الفترة مع إجمالي المدين والدائن والرصيد الختامي'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <button
            type="button"
            onClick={() => handleExport(requestParams)}
            disabled={isExporting}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            <Download size={16} />
            {isExporting ? 'جاري التصدير...' : 'تصدير إكسل'}
          </button>
        </div>
      </div>

      <div className="relative space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <ResetFiltersButton
          filters={filters}
          onReset={() =>
            updateFilters({
              ...initialFilters,
              ...getInitialReportFilters(report),
            })
          }
        />
        <ReportFilters
          report={activeReport}
          filters={filters}
          onChange={(field, value) =>
            updateFilters({
              ...filters,
              [field]: value,
              ...(field === 'costCenterId'
                ? { filterByCostCenter: Boolean(value) }
                : {}),
            })
          }
          renderField={(field, props) =>
            ['fromLevel', 'toLevel', 'accountLevel'].includes(field) ? (
              <FormInput {...props} as="select" placeholder="جميع المستويات">
                <option value="">جميع المستويات</option>
                {[1, 2, 3, 4, 5, 6].map((level) => (
                  <option key={level} value={level}>
                    المستوى {level}
                  </option>
                ))}
              </FormInput>
            ) : null
          }
        />
      </div>

      {/* Tree Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-gray-400">
            <RefreshCw size={24} className="animate-spin ml-2" />
            جاري تحميل {report.title}...
          </div>
        ) : error ? (
          <div role="alert" className="space-y-3 p-8 text-center text-red-700">
            <p>
              {error.response?.data?.message || `تعذر تحميل ${report.title}`}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="text-primary underline"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : treeData.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            لا توجد بيانات لعرضها
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm" dir="rtl">
              <thead>
                <tr className="bg-gradient-to-r from-primary to-primary/90 text-white">
                  <th className="px-4 py-3.5 text-right font-semibold">
                    الحساب
                  </th>
                  {amountColumns.map((column) => (
                    <th
                      key={column.key}
                      className="px-4 py-3.5 text-left font-semibold whitespace-nowrap"
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {treeData.map((root) => (
                  <TrialBalanceRow
                    key={trialBalanceNodeKey(root)}
                    node={root}
                    level={0}
                    expandedNodes={expandedNodes}
                    loadingNodes={loadingNodes}
                    onToggle={handleToggle}
                  />
                ))}
              </tbody>
              {hasTotals && (
                <tfoot>
                  <tr className="bg-gradient-to-l from-primary/10 to-primary/5 border-t-2 border-primary/20">
                    <td className="px-4 py-4 text-right font-bold text-gray-900 text-base">
                      الإجمالي
                    </td>
                    {amountColumns.map((column) => (
                      <td
                        key={column.key}
                        className={`px-4 py-4 text-left font-bold text-base whitespace-nowrap ${column.tone}`}
                        dir="ltr"
                      >
                        {displayAmount(rootsResponse[column.totalKey])}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const TrialBalancePage = ({ detailed = false }) => {
  const [searchParams] = useSearchParams();
  return (
    <TrialBalanceReport
      key={searchParams.toString()}
      searchParams={searchParams}
      detailed={detailed}
    />
  );
};

export default TrialBalancePage;
