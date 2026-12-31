import { useTranslation as useTransactionTranslation } from 'react-i18next';
import PageHeading from '../../../../shared/ui/page-heading';
import { BookOpen, CheckCircle2, Plus } from 'lucide-react';
import PageLoader from '../../../../shared/ui/page-loader';
import Pagination from '../../../../shared/ui/pagination';
import Table from '../../../../shared/ui/table';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import JournalEntryFilters from '../components/journal-entry-filters';
import useDailyEntries from '../hooks/use-daily-entries';
import { entriesCols } from '../utils/journal-entry.utils';
import BulkPostJournalEntries from '../components/bulk-post-journal-entries';
import JournalEntryActions from '../components/journal-entry-actions';
const DailyEntriesPage = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  // All page state, data fetching, and handlers live in this hook
  const {
    entries,
    totalPages,
    filters,
    setFilters,
    isLoading,
    handlePageChange,
    handlePageSizeChange,
    handleRowClick,
    handleAddEntry,
    selectedEntries,
    canSelectEntry,
    allEligibleSelected,
    toggleEntry,
    toggleAllEntries,
    isBulkPostOpen,
    setBulkPostOpen,
    bulkPostMutation,
    handleBulkPostSuccess,
  } = useDailyEntries();
  const columns = [
    {
      header: transactionT('labels.select266'),
      key: 'selection',
      type: 'custom',
      render: (entry) => (
        <input
          type="checkbox"
          aria-label={transactionT('labels.selectEntry', {
            value1: entry.journalEntryNumber || entry.journalEntryID,
          })}
          checked={selectedEntries.some(
            (selected) => selected.journalEntryID === entry.journalEntryID
          )}
          disabled={!canSelectEntry(entry) || bulkPostMutation.isPending}
          onClick={(event) => event.stopPropagation()}
          onChange={() => toggleEntry(entry)}
          className="h-4 w-4 accent-primary"
        />
      ),
    },
    ...entriesCols.map((column) =>
      column.key === 'actions'
        ? {
            ...column,
            render: (entry) => (
              <JournalEntryActions
                entry={entry}
                disabled={bulkPostMutation.isPending}
              />
            ),
          }
        : column
    ),
  ];
  if (isLoading && !entries.length) {
    return <PageLoader label={transactionT('labels.loadingJournalEntries')} />;
  }
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: transactionT('labels.journalEntries'),
          },
        ]}
      />

      <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <PageHeading icon={<BookOpen size={20} />}>
            <h1 className="text-xl font-bold md:text-2xl">
              {transactionT('labels.journalEntries')}
            </h1>
            <p className="text-sm text-gray-600">
              {transactionT('labels.manageAllJournalEntriesInOnePlace')}
            </p>
          </PageHeading>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setBulkPostOpen(true)}
            disabled={isLoading || bulkPostMutation.isPending}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 size={16} />
            {transactionT('labels.bulkPosting')}{' '}
            {selectedEntries.length > 0 ? `(${selectedEntries.length})` : ''}
          </button>
          <button
            type="button"
            onClick={handleAddEntry}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-white transition-colors hover:bg-primary/90"
          >
            <Plus size={16} />
            {transactionT('labels.addNewEntry')}
          </button>
        </div>
      </div>

      <JournalEntryFilters filters={filters} setFilters={setFilters} />

      <div className="overflow-hidden rounded-xl bg-white">
        <div className="flex flex-wrap items-center gap-4 border-b border-gray-100 p-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={allEligibleSelected}
              disabled={
                isLoading ||
                bulkPostMutation.isPending ||
                !entries.some(canSelectEntry)
              }
              onChange={toggleAllEntries}
              className="h-4 w-4 accent-primary"
            />
            {transactionT('labels.selectEligibleEntriesOnThisPage')}
          </label>
          <span className="text-gray-500">
            {transactionT('selection.count', {
              count: selectedEntries.length,
            })}
          </span>
        </div>
        <Table
          columns={columns}
          data={entries}
          loading={isLoading}
          onRowClick={handleRowClick}
        />
      </div>

      <Pagination
        currentPage={filters.pageNumber}
        totalPages={totalPages}
        pageSize={filters.pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />
      {isBulkPostOpen && (
        <BulkPostJournalEntries
          selectedEntries={selectedEntries}
          filters={filters}
          mutation={bulkPostMutation}
          onClose={() => setBulkPostOpen(false)}
          onSuccess={handleBulkPostSuccess}
        />
      )}
    </div>
  );
};
export default DailyEntriesPage;
