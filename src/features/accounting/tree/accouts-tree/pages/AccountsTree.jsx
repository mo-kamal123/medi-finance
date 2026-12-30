import {
  accountingName,
  accountingTypeLabel,
} from '../../../accounting-i18n.js';
import { useTranslation } from 'react-i18next';
import KpiCard from '../../../../../shared/ui/kpi-card';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Ban,
  FileText,
  FolderTree,
  ChevronsDownUp,
  ChevronsUpDown,
  // Link,
  Lock,
  Pencil,
  PlusIcon,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import TreeNode, { GRID_COLUMNS } from '../../components/tree-node';
import AccountActionsMenu from '../../components/account-actions-menu';
import { filterTree } from '../../utils/filterTree';
import FormInput from '../../../../../shared/ui/input';
import SearchFilter from '../../../../../shared/components/search-filter';
import Breadcrumb from '../../../../../shared/ui/breadcrumb';
import { useNavigate } from 'react-router-dom';
import ConfirmModal from '../../../../../shared/ui/modal';
import { useDebounce } from '../../../../../shared/lib/use-debounce';
import useAccountRoots from '../hooks/use-account-roots';
import useSearchAccounts from '../hooks/use-search-accounts';
import { getAccountChildren, getAccountsTree } from '../api/accounts-tree';
import { getErrorMessage, toast } from '../../../../../shared/lib/toast';
const getAccountId = (account) => account.accountID ?? account.id;
const attachChildren = (nodes, cache) =>
  nodes.map((node) => ({
    ...node,
    children: cache[getAccountId(node)]
      ? attachChildren(cache[getAccountId(node)], cache)
      : (node.children ?? []),
  }));
const flattenTree = (nodes) => {
  const result = [];
  const walk = (list) => {
    list.forEach((node) => {
      result.push(node);
      if (node.children?.length) walk(node.children);
    });
  };
  walk(nodes);
  return result;
};
const AccountsTree = () => {
  const { t } = useTranslation('accounting');
  const [searchQuery, setSearchQuery] = useState('');
  const [fromLevel, setFromLevel] = useState('');
  const [toLevel, setToLevel] = useState('');
  const [levelFilters, setLevelFilters] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [expandedAll, setExpandedAll] = useState(null);
  const [fullTree, setFullTree] = useState(null);
  const [treeLoading, setTreeLoading] = useState(false);
  const treePendingRef = useRef(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState(null);
  const [childrenCache, setChildrenCache] = useState({});
  const [loadingNodes, setLoadingNodes] = useState({});
  const pendingRef = useRef({});
  const { data: roots = [], isLoading: rootsLoading } = useAccountRoots({
    isActive: true,
  });
  const navigate = useNavigate();
  const debouncedSearch = useDebounce(searchQuery, 500);
  const isSearching = searchQuery.trim().length > 0 && levelFilters === null;
  const { data: searchResults = [], isFetching: searchLoading } =
    useSearchAccounts({
      searchText: levelFilters === null ? debouncedSearch : '',
      accountType: filterType,
    });
  const treeWithChildren = useMemo(
    () => fullTree ?? attachChildren(roots, childrenCache),
    [fullTree, roots, childrenCache]
  );
  const allAccounts = useMemo(
    () => flattenTree(treeWithChildren),
    [treeWithChildren]
  );
  const filteredTree = useMemo(() => {
    return filterTree(treeWithChildren, searchQuery, filterType);
  }, [treeWithChildren, searchQuery, filterType]);
  const accountTypes = useMemo(() => {
    const types = new Set(allAccounts.map((acc) => acc.accountType));
    return Array.from(types).sort();
  }, [allAccounts]);
  const stats = useMemo(() => {
    const total = allAccounts.length;
    const active = allAccounts.filter((acc) => acc.isActive).length;
    const byType = accountTypes.reduce((acc, type) => {
      acc[type] = allAccounts.filter((t) => t.accountType === type).length;
      return acc;
    }, {});
    return {
      total,
      active,
      byType,
    };
  }, [allAccounts, accountTypes]);
  const handleExpand = useCallback(
    async (node) => {
      if (fullTree !== null) return;
      const id = getAccountId(node);
      if (!node.hasChildren) return;
      if (pendingRef.current[id]) return;
      pendingRef.current[id] = true;
      setLoadingNodes((prev) => ({
        ...prev,
        [id]: true,
      }));
      try {
        const data = await getAccountChildren(id);
        setChildrenCache((prev) => ({
          ...prev,
          [id]: data,
        }));
      } finally {
        setLoadingNodes((prev) => ({
          ...prev,
          [id]: false,
        }));
        delete pendingRef.current[id];
      }
    },
    [fullTree]
  );
  const handleResetLevels = () => {
    if (treePendingRef.current) return;
    setFromLevel('');
    setToLevel('');
    setLevelFilters(null);
    setFullTree(null);
    setExpandedAll(false);
  };
  const handleApplyLevels = async (event) => {
    event.preventDefault();
    if (treePendingRef.current) return;
    const params = {};
    for (const [key, value] of Object.entries({
      fromLevel,
      toLevel,
    })) {
      if (value === '') continue;
      const level = Number(value);
      if (!Number.isInteger(level) || level < 1 || level > 6) {
        toast.error(t('accounting:messages.levelMustBeAnIntegerBetween1And6'));
        return;
      }
      params[key] = level;
    }
    if (
      params.fromLevel != null &&
      params.toLevel != null &&
      params.fromLevel > params.toLevel
    ) {
      toast.error(
        t('accounting:messages.theStartLevelMustNotExceedTheEndLevel')
      );
      return;
    }
    if (Object.keys(params).length === 0) {
      handleResetLevels();
      return;
    }
    treePendingRef.current = true;
    setTreeLoading(true);
    try {
      const data = await getAccountsTree(params);
      setFullTree(data);
      setLevelFilters(params);
      setExpandedAll(true);
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          t('accounting:labels.unableToLoadTheChartOfAccounts')
        )
      );
    } finally {
      treePendingRef.current = false;
      setTreeLoading(false);
    }
  };
  const handleToggleAll = async () => {
    if (treePendingRef.current) return;
    if (expandedAll) {
      setExpandedAll(false);
      return;
    }
    treePendingRef.current = true;
    setTreeLoading(true);
    try {
      const data = await getAccountsTree(levelFilters ?? {});
      setFullTree(data);
      setSearchQuery('');
      setFilterType('all');
      setExpandedAll(true);
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          t('accounting:labels.unableToLoadTheChartOfAccounts')
        )
      );
    } finally {
      treePendingRef.current = false;
      setTreeLoading(false);
    }
  };
  const isLoading = useCallback(
    (node) => !!loadingNodes[node.accountID],
    [loadingNodes]
  );
  const editAccount = (account) => {
    navigate(`${getAccountId(account)}`);
  };
  const addSubAccount = (account) => {
    navigate(`new?parentId=${getAccountId(account)}`);
  };
  const disableAccount = (account) => {
    setSelectedNode(account);
    setModalOpen(true);
  };
  const handleConfirmDisable = () => {
    console.log(t('accounting:labels.disabled2'), selectedNode);
    setModalOpen(false);
  };
  const actions = [
    {
      label: t('accounting:labels.editAccount'),
      onClick: editAccount,
      icon: Pencil,
    },
    {
      label: t('accounting:labels.addSubaccount'),
      onClick: addSubAccount,
      icon: PlusCircle,
    },
    {
      label: t('accounting:labels.disableAccount'),
      onClick: disableAccount,
      icon: Ban,
      danger: true,
    },
  ];
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: t('accounting:labels.chartOfAccounts'),
          },
        ]}
      />
      {/* Header */}
      <div className="bg-white rounded-xl p-6  border border-gray-200">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderTree size={20} aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-bold md:text-2xl">
                {t('accounting:labels.chartOfAccounts')}
              </h1>
              <p className="text-gray-600 text-sm">
                {t('accounting:labels.viewAndManageAllAccountingAccounts')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAll}
              disabled={rootsLoading || treeLoading}
              aria-expanded={!!expandedAll}
              aria-busy={treeLoading}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {treeLoading ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : expandedAll ? (
                <ChevronsDownUp size={16} />
              ) : (
                <ChevronsUpDown size={16} />
              )}
              {treeLoading
                ? t('accounting:labels.loadingTree')
                : expandedAll
                  ? t('accounting:labels.collapseAll')
                  : t('accounting:labels.expandAll')}
            </button>
            {/* <button
              onClick={() => navigate('/link')}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors flex items-center gap-2"
             >
              <Link size={16} />
              ربط
             </button> */}
            <button
              onClick={() => navigate('new')}
              className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
            >
              <PlusIcon size={16} />
              {t('accounting:labels.create')}
            </button>
          </div>
        </div>
      </div>
      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: t('accounting:labels.totalAccounts'),
            value: stats.total,
            color: 'text-gray-900',
          },
          {
            label: t('accounting:labels.active3'),
            value: stats.active,
            color: 'text-emerald-700',
          },
          {
            label: t('accounting:labels.inactive2'),
            value: stats.total - stats.active,
            color: 'text-red-600',
          },
          {
            label: t('accounting:labels.accountTypes'),
            value: accountTypes.length,
            color: 'text-primary',
          },
        ].map((card) => (
          <KpiCard
            key={card.label}
            label={card.label}
            value={card.value}
            tone={card.color}
          />
        ))}
      </div>
      {/* Search and Filter */}
      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
        <SearchFilter
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filterValue={filterType}
          onFilterChange={setFilterType}
          filterOptions={accountTypes.map((value) => ({
            value,
            label: accountingTypeLabel(value),
          }))}
          searchPlaceholder={t('accounting:labels.searchForAnAccount')}
          allLabel={t('accounting:labels.allTypes2')}
        />
        <form
          onSubmit={handleApplyLevels}
          className="grid grid-cols-1 items-end gap-4 border-t border-gray-100 pt-4 md:grid-cols-2 xl:grid-cols-4"
        >
          <FormInput
            id="accounts-from-level"
            label={t('accounting:labels.fromLevel')}
            as="select"
            placeholder={t('accounting:labels.allLevels2')}
            value={fromLevel}
            onChange={(event) => setFromLevel(event.target.value)}
            disabled={treeLoading}
          >
            <option value="">{t('accounting:labels.allLevels2')}</option>
            {[1, 2, 3, 4, 5, 6].map((level) => (
              <option key={level} value={level}>
                {t('accounting:labels.level')} {level}
              </option>
            ))}
          </FormInput>
          <FormInput
            id="accounts-to-level"
            label={t('accounting:labels.toLevel')}
            as="select"
            placeholder={t('accounting:labels.allLevels2')}
            value={toLevel}
            onChange={(event) => setToLevel(event.target.value)}
            disabled={treeLoading}
          >
            <option value="">{t('accounting:labels.allLevels2')}</option>
            {[1, 2, 3, 4, 5, 6].map((level) => (
              <option key={level} value={level}>
                {t('accounting:labels.level')} {level}
              </option>
            ))}
          </FormInput>
          <button
            type="submit"
            disabled={treeLoading}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('accounting:labels.applyLevels')}
          </button>
          <button
            type="button"
            onClick={handleResetLevels}
            disabled={
              treeLoading || (!fromLevel && !toLevel && levelFilters === null)
            }
            className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('accounting:labels.resetLevels')}
          </button>
        </form>
      </div>

      {/* Tree View */}
      <div className="bg-white rounded-xl  border border-gray-200 overflow-hidden">
        {/* Header Row */}
        <div className="max-h-150 overflow-auto">
          <div className="min-w-[620px]">
            <div
              className="sticky top-0 z-10 grid items-center bg-primary px-3 py-4 text-start text-sm font-semibold text-white select-none"
              style={{
                gridTemplateColumns: GRID_COLUMNS,
              }}
            >
              <span className="ps-[54px]">
                {t('accounting:labels.accountName')}
              </span>
              <span>{t('accounting:labels.code')}</span>
              <span>{t('accounting:labels.status')}</span>
              <span>{t('accounting:labels.locked')}</span>
              <span>{t('accounting:labels.actions')}</span>
            </div>

            <div>
              {rootsLoading || treeLoading ? (
                <div
                  role="status"
                  className="flex items-center justify-center py-12 text-gray-400"
                >
                  <RefreshCw size={24} className="animate-spin me-2" />
                  {t('accounting:labels.loadingAccounts')}
                </div>
              ) : isSearching ? (
                searchLoading && searchResults.length === 0 ? (
                  <div className="flex items-center justify-center py-12 text-gray-400">
                    <RefreshCw size={24} className="animate-spin me-2" />
                    {t('accounting:labels.searching')}
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500">
                      {t('accounting:labels.noAccountsMatchYourSearch')}
                    </p>
                  </div>
                ) : (
                  <div>
                    {searchResults.map((account) => (
                      <div
                        key={getAccountId(account)}
                        className="grid items-center border-b border-gray-200 py-4 px-3 hover:bg-gray-50 transition-colors"
                        style={{
                          gridTemplateColumns: GRID_COLUMNS,
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0 ps-7">
                          <FileText
                            size={18}
                            className="shrink-0 text-gray-400"
                          />
                          <span className="text-lg font-medium text-gray-900 truncate">
                            {accountingName(account)}
                          </span>
                        </div>
                        <span className="text-sm font-mono text-gray-500 truncate">
                          {account.accountCode}
                        </span>
                        <span
                          className={`text-sm font-medium ${account.isActive !== false ? 'text-emerald-600' : 'text-red-500'}`}
                        >
                          {account.isActive !== false
                            ? t('accounting:labels.active2')
                            : t('accounting:labels.inactive3')}
                        </span>
                        {account.lockedInJournal ? (
                          <span className="flex items-center gap-1 text-amber-600">
                            <Lock size={12} />
                            <span className="text-[10px] font-semibold">
                              {t('accounting:labels.locked')}
                            </span>
                          </span>
                        ) : (
                          <span className="text-sm text-gray-300">-</span>
                        )}
                        <div
                          className="flex justify-start"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <AccountActionsMenu
                            node={account}
                            actions={actions}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : filteredTree.length > 0 ? (
                <div>
                  {filteredTree.map((account) => (
                    <TreeNode
                      key={getAccountId(account)}
                      node={account}
                      expandedAll={expandedAll}
                      getLabel={(a) => accountingName(a)}
                      getCode={(a) => a.accountCode}
                      getChildren={(a) => a.children}
                      getParentId={(a) => a.parentId}
                      onExpand={handleExpand}
                      isLoading={isLoading}
                      actions={actions}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">
                    {t('accounting:labels.noAccountsMatchYourSearch')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <ConfirmModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={handleConfirmDisable}
        title={t('accounting:labels.disableAccount')}
        description={t(
          'accounting:messages.areYouSureYouWantToDisableAccount',
          {
            v0: accountingName(selectedNode),
          }
        )}
        confirmText={t('accounting:labels.yesDisable')}
        cancelText={t('accounting:labels.cancel')}
      />
    </div>
  );
};
export default AccountsTree;
