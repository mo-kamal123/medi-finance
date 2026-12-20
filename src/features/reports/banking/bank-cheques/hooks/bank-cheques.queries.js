import { useQuery, keepPreviousData } from '@tanstack/react-query';
import {
  getBankChequesReport,
  getVoidedChequesReport,
} from '../api/bank-cheques.api';
import { bankChequesReportKeys } from './bank-cheques.keys';

export const useBankChequesReport = (
  filters,
  reportType = 'All',
  validDates = true
) => {
  return useQuery({
    queryKey: [...bankChequesReportKeys.list(filters), reportType],
    queryFn: () =>
      reportType === 'Voided'
        ? getVoidedChequesReport(filters)
        : getBankChequesReport(filters),
    placeholderData: keepPreviousData,
    enabled:
      validDates &&
      (reportType === 'Voided' ||
        !!filters?.bankAccountId ||
        !!filters?.bankId),
  });
};
