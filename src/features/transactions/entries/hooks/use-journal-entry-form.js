import { useTransactionFormLanguage } from '../../use-transaction-form-language.js';
import { transactionName, transactionLabel } from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '../../../../shared/lib/toast';
import { useCurrencies } from '../../commercial-papers/hooks/commercial-papers.queries';
import { journalEntrySchema } from '../validation/journal-entry.validation';
import { calculateJournalEntryBalance } from '../utils/journal-entry-balance';
import {
  useCreateJournalEntry,
  usePostJournalEntry,
  useReverseJournalEntry,
  useUpdateJournalEntry,
} from './entries.mutations';
import { getInvoiceForCashVoucher } from '../../cash-vouchers/api/cash-vouchers.api';
import { useJournalEntryStatuses } from './entries.queries';
import {
  buildJournalEntryPayload,
  isJournalEntryPosted,
  isJournalEntryReversed,
} from '../utils/journal-entry.utils';
const getToday = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
const createDetailRow = () => ({
  rowKey: `row-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  invoiceNumber: '',
  accountID: '',
  costCenterID: '',
  customerID: '',
  customerPolicyID: '',
  supplierID: '',
  customerNameAr: '',
  supplierNameAr: '',
  recordDate: getToday(),
  documentNumber: '',
  debitAmount: '',
  creditAmount: '',
  description: '',
});
const toDateValue = (v) => (v ? String(v).split('T')[0] : '');
const EMPTY_DETAILS = [];
const mapEntryToForm = (entry) => {
  const mapDetail = (d) => ({
    rowKey: `detail-${d.journalEntryDetailID || Math.random()}`,
    journalEntryDetailID: d.journalEntryDetailID ?? null,
    invoiceNumber: d.invoiceNumber ?? d.batchNumber ?? '',
    accountID: d.accountID ? String(d.accountID) : d.id ? String(d.id) : '',
    accountCode: d.accountCode ?? '',
    accountNameEn: d.accountNameEn || '',
    costCenterNameEn: d.costCenterNameEn || '',
    customerNameEn: d.customerNameEn || '',
    supplierNameEn: d.supplierNameEn || '',
    accountNameAr: d.accountNameAr || d.accountName || d.accountNameEn || '',
    costCenterID: d.costCenterID != null ? String(d.costCenterID) : '',
    costCenterCode: d.costCenterCode ?? '',
    costCenterNameAr: d.costCenterNameAr || d.costCenterNameEn || '',
    customerID: d.customerID > 0 ? String(d.customerID) : '',
    customerPolicyID:
      (d.customerPolicyID ?? d.customerPolicyId) > 0
        ? String(d.customerPolicyID ?? d.customerPolicyId)
        : '',
    supplierID: d.supplierID > 0 ? String(d.supplierID) : '',
    customerNameAr:
      d.customerNameAr || d.customerName || d.customerNameEn || '',
    supplierNameAr:
      d.supplierNameAr || d.supplierName || d.supplierNameEn || '',
    recordDate: toDateValue(d.recordDate),
    documentNumber: d.documentNumber ?? '',
    debitAmount: d.debitAmount != null ? String(d.debitAmount) : '',
    creditAmount: d.creditAmount != null ? String(d.creditAmount) : '',
    description: d.description ?? d.descriptionAr ?? '',
  });
  return {
    entryDate: toDateValue(entry.entryDate) || getToday(),
    journalType: entry.journalType ?? '',
    description: entry.description ?? entry.descriptionAr ?? '',
    referenceNumber: entry.referenceNumber ?? '',
    statusID: entry.statusID != null ? String(entry.statusID) : '0',
    currencyID: entry.currencyID ? String(entry.currencyID) : '',
    exchangeRate: entry.exchangeRate != null ? String(entry.exchangeRate) : '1',
    details: entry.details?.length
      ? entry.details.map(mapDetail)
      : [createDetailRow(), createDetailRow()],
  };
};
const useJournalEntryForm = ({
  defaultValues = {},
  mode = 'create',
  viewOnly = false,
  initialParty,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createMutation = useCreateJournalEntry();
  const updateMutation = useUpdateJournalEntry();
  const postMutation = usePostJournalEntry();
  const reverseMutation = useReverseJournalEntry();
  const { data: currencies = [] } = useCurrencies();
  const { data: statuses = [] } = useJournalEntryStatuses();
  const isEditMode = mode === 'edit';
  const entryId = defaultValues?.journalEntryID || defaultValues?.id;
  const [pendingPayload, setPendingPayload] = useState(null);
  const currencyOptions = currencies.map((c) => ({
    value: String(c.currencyID),
    label:
      transactionName(c, 'currencyName') || c.currencyNameEn || c.currencyCode,
  }));
  const statusOptions = statuses.map((s) => ({
    value: String(s.id),
    label: transactionLabel(transactionName(s)),
  }));
  const {
    register,
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    setError,
    formState: { errors },
    trigger: triggerTransactionValidation,
  } = useForm({
    defaultValues: (() => {
      const values = mapEntryToForm(defaultValues);
      if (
        !isEditMode &&
        ['customer', 'supplier'].includes(initialParty?.type)
      ) {
        const prefix = initialParty.type;
        values.details[0][prefix + 'ID'] = initialParty.id;
        values.details[0][prefix + 'NameAr'] = initialParty.name || '';
      }
      return values;
    })(),
    resolver: zodResolver(journalEntrySchema),
  });
  useTransactionFormLanguage(errors, triggerTransactionValidation);
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'details',
  });
  const watchedDetails =
    useWatch({
      control,
      name: 'details',
    }) ?? EMPTY_DETAILS;
  const watchedStatusID = useWatch({
    control,
    name: 'statusID',
  });
  const watchedExchangeRate = useWatch({
    control,
    name: 'exchangeRate',
  });

  // Reset form when switching to an existing entry (reset/defaultValues intentionally excluded)
  useEffect(() => {
    if (isEditMode && defaultValues?.journalEntryID) {
      reset(mapEntryToForm(defaultValues));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode, defaultValues?.journalEntryID, defaultValues?.modifiedAt]);

  // Default currency to EGP when currencies load (getValues/setValue intentionally excluded)
  useEffect(() => {
    if (!isEditMode && currencies.length > 0 && !getValues('currencyID')) {
      const egp = currencies.find(
        (c) =>
          c.currencyCode?.toUpperCase() === 'EGP' ||
          c.currencyNameAr?.includes('جنيه')
      );
      if (egp) {
        setValue('currencyID', String(egp.currencyID));
        setValue('exchangeRate', '1');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currencies, isEditMode]);
  const { totalDebit, totalCredit, isBalanced } = useMemo(
    () => calculateJournalEntryBalance(watchedDetails),
    [watchedDetails]
  );
  const selectedStatus = statusOptions.find(
    (s) => s.value === String(watchedStatusID)
  );
  const entryStatus =
    selectedStatus?.label || defaultValues.statusName || defaultValues.status;
  const isPosted = isJournalEntryPosted({
    ...defaultValues,
    statusID: Number(watchedStatusID) || 0,
    statusName: entryStatus,
  });
  const isReversed = isJournalEntryReversed({
    ...defaultValues,
    statusName: entryStatus,
  });

  // Mutual exclusion: setting debit clears credit and vice versa
  const handleAmountChange = (index, field, value) => {
    const opposite = field === 'debitAmount' ? 'creditAmount' : 'debitAmount';
    setValue(`details.${index}.${field}`, value);
    if (value !== '') setValue(`details.${index}.${opposite}`, '');
  };

  // Mutual exclusion: selecting a customer clears supplier
  const handleCustomerChange = (
    index,
    value,
    entityName,
    customerPolicyID = null
  ) => {
    setValue(`details.${index}.customerID`, value);
    setValue(
      `details.${index}.customerPolicyID`,
      value && customerPolicyID != null ? String(customerPolicyID) : ''
    );
    setValue(`details.${index}.customerNameAr`, value ? entityName || '' : '');
    if (value) {
      setValue(`details.${index}.supplierID`, '');
      setValue(`details.${index}.supplierNameAr`, '');
    }
  };

  // Mutual exclusion: selecting a supplier clears customer
  const handleSupplierChange = (index, value, entityName) => {
    setValue(`details.${index}.supplierID`, value);
    setValue(`details.${index}.supplierNameAr`, value ? entityName || '' : '');
    if (value) {
      setValue(`details.${index}.customerID`, '');
      setValue(`details.${index}.customerPolicyID`, '');
      setValue(`details.${index}.customerNameAr`, '');
    }
  };

  // Fetch invoice details and auto-fill the current detail row
  const handleLoadInvoiceDetails = async (index) => {
    const invoiceNumber = String(
      watchedDetails[index]?.invoiceNumber || ''
    ).trim();
    if (!invoiceNumber) {
      toast.error(transactionT('labels.enterTheInvoiceNumberFirst'));
      return;
    }
    try {
      const response = await getInvoiceForCashVoucher(invoiceNumber);
      const invoice = response?.data ?? response;
      if (!invoice) {
        toast.error(transactionT('labels.unableToRetrieveInvoiceDetails'));
        return;
      }
      setValue(
        `details.${index}.accountID`,
        invoice.accountID ? String(invoice.accountID) : ''
      );
      setValue(`details.${index}.debitAmount`, String(invoice.amount ?? ''));
      setValue(`details.${index}.creditAmount`, '');
      setValue(
        `details.${index}.documentNumber`,
        invoice.invoiceNumber || invoiceNumber
      );
      const customerID = invoice.customerID ?? invoice.customerId;
      const supplierID = invoice.supplierID ?? invoice.supplierId;
      const partyName = invoice.name || '';
      setValue(
        `details.${index}.customerPolicyID`,
        customerID &&
          (invoice.customerPolicyID ?? invoice.customerPolicyId) != null
          ? String(invoice.customerPolicyID ?? invoice.customerPolicyId)
          : ''
      );
      if (customerID) {
        setValue(`details.${index}.customerID`, String(customerID));
        setValue(`details.${index}.customerNameAr`, partyName);
        setValue(`details.${index}.supplierID`, '');
        setValue(`details.${index}.supplierNameAr`, '');
      } else if (supplierID) {
        setValue(`details.${index}.supplierID`, String(supplierID));
        setValue(`details.${index}.supplierNameAr`, partyName);
        setValue(`details.${index}.customerID`, '');
        setValue(`details.${index}.customerNameAr`, '');
      }
      toast.success(transactionT('labels.invoiceDetailsLoaded'));
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          transactionT('labels.failedToRetrieveInvoiceDetails')
      );
    }
  };

  // Post the saved entry (edit mode only)
  const handlePostEntry = () => {
    if (!entryId) return;
    if (isPosted) {
      toast.info(transactionT('labels.thisEntryHasAlreadyBeenPosted'));
      return;
    }
    if (isReversed) {
      toast.info(transactionT('labels.aReversedEntryCannotBePosted'));
      return;
    }
    postMutation.mutate({
      id: entryId,
      postedBy: 'ms',
    });
  };

  // Reverse the posted entry (edit mode only)
  const handleReverseEntry = () => {
    if (!entryId) return;
    if (isReversed) {
      toast.info(transactionT('labels.thisEntryHasAlreadyBeenReversed'));
      return;
    }
    if (!isPosted) {
      toast.info(transactionT('labels.postTheEntryBeforeReversingIt'));
      return;
    }
    reverseMutation.mutate({
      id: entryId,
      reversedBy: 'ms',
    });
  };

  // Build API payload, guard locked accounts, then submit
  const onSubmit = (data) => {
    if (
      viewOnly ||
      (isEditMode && isPosted) ||
      createMutation.isPending ||
      updateMutation.isPending
    )
      return;
    const getCachedAccount = (id) => queryClient.getQueryData(['account', id]);
    let hasLockedAccount = false;
    data.details.forEach((d, index) => {
      if (!d.accountID) return;
      const account = getCachedAccount(d.accountID);
      if (account?.lockedInJournal) {
        hasLockedAccount = true;
        setError(`details.${index}.accountID`, {
          type: 'locked',
          message: transactionT('labels.thisAccountIsLockedAndCannotBeUsed'),
        });
      }
    });
    if (hasLockedAccount) {
      toast.error(
        transactionT('labels.anEntryCannotBeCreatedUsingALockedAccount')
      );
      return;
    }
    setPendingPayload(
      buildJournalEntryPayload(data, {
        isCreate: !isEditMode,
      })
    );
  };
  const confirmSave = () => {
    if (!pendingPayload || createMutation.isPending || updateMutation.isPending)
      return;
    const payload = pendingPayload;
    setPendingPayload(null);
    if (isEditMode) {
      updateMutation.mutate(
        {
          id: entryId,
          ...payload,
        },
        {
          onSuccess: () => navigate('/entries'),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => navigate('/entries'),
      });
    }
  };
  const readOnly = viewOnly || (isEditMode && isPosted);

  // Update the exchange rate field
  const handleExchangeRateChange = (e) =>
    setValue('exchangeRate', e.target.value);
  return {
    navigate,
    register,
    control,
    errors,
    isSaveConfirmationOpen: pendingPayload !== null,
    cancelSave: () => setPendingPayload(null),
    confirmSave,
    submitHandler: handleSubmit(onSubmit, (validationErrors) => {
      toast.error(
        validationErrors.balance?.message ||
          transactionT('labels.unableToSaveTheEntryReviewTheRequiredFieldsAnd')
      );
    }),
    fields,
    append,
    remove,
    watchedDetails,
    watchedExchangeRate,
    currencyOptions,
    statusOptions,
    isEditMode,
    entryId,
    createMutation,
    updateMutation,
    postMutation,
    reverseMutation,
    totalDebit,
    totalCredit,
    isBalanced,
    isPosted,
    isReversed,
    readOnly,
    createDetailRow,
    handleAmountChange,
    handleCustomerChange,
    handleSupplierChange,
    handleLoadInvoiceDetails,
    handlePostEntry,
    handleReverseEntry,
    handleExchangeRateChange,
  };
};
export default useJournalEntryForm;
