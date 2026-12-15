import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJournalEntries } from './entries.queries';
import { isJournalEntryPosted, isJournalEntryReversed } from '../utils/journal-entry.utils';
import { usePostBulkJournalEntries } from './entries.mutations';
import {
  buildJournalEntryQueryParams,
  DEFAULT_JOURNAL_ENTRY_FILTERS,
} from '../utils/journal-entry-filters.utils';

const useDailyEntries = () => {
  // Local filter state for the entries list
  const [filters, setFilterState] = useState(DEFAULT_JOURNAL_ENTRY_FILTERS);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isBulkPostOpen, setBulkPostOpen] = useState(false);
  const bulkPostMutation = usePostBulkJournalEntries();
  const setFilters = useCallback((value) => {
    setSelectedIds([]);
    setFilterState(value);
  }, []);
  const navigate = useNavigate();

  // Build API query params from the current filters
  const queryParams = useMemo(
    () => buildJournalEntryQueryParams(filters),
    [filters]
  );

  // Fetch the paginated journal entries
  const { data, isLoading } = useJournalEntries(queryParams);

  const entries = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const canSelectEntry = (entry) => !isJournalEntryPosted(entry) && !isJournalEntryReversed(entry);
  const eligibleEntries = entries.filter(canSelectEntry);
  const selectedEntries = eligibleEntries.filter((entry) => selectedIds.includes(entry.journalEntryID));
  const allEligibleSelected = eligibleEntries.length > 0 && selectedEntries.length === eligibleEntries.length;
  const toggleEntry = (entry) => {
    if (!canSelectEntry(entry) || bulkPostMutation.isPending) return;
    setSelectedIds((prev) => prev.includes(entry.journalEntryID)
      ? prev.filter((id) => id !== entry.journalEntryID)
      : [...prev, entry.journalEntryID]);
  };
  const toggleAllEntries = () => {
    if (bulkPostMutation.isPending) return;
    setSelectedIds(allEligibleSelected ? [] : eligibleEntries.map((entry) => entry.journalEntryID));
  };

  // Update the current page
  const handlePageChange = (pageNumber) =>
    setFilters((prev) => ({ ...prev, pageNumber }));

  // Update the page size and reset to the first page
  const handlePageSizeChange = (pageSize) =>
    setFilters((prev) => ({ ...prev, pageSize, pageNumber: 1 }));

  // Open details without losing the current list filters and page.
  const handleRowClick = (row) =>
    window.open(`/entries/${row.journalEntryID}`, '_blank', 'noopener,noreferrer');

  return {
    entries,
    totalPages,
    filters,
    setFilters,
    isLoading,
    handlePageChange,
    handlePageSizeChange,
    handleRowClick,
    handleAddEntry: () => navigate('/entries/new'),
    selectedEntries,
    canSelectEntry,
    allEligibleSelected,
    toggleEntry,
    toggleAllEntries,
    isBulkPostOpen,
    setBulkPostOpen,
    bulkPostMutation,
    handleBulkPostSuccess: () => {
      setSelectedIds([]);
      setBulkPostOpen(false);
    },
  };
};

export default useDailyEntries;
