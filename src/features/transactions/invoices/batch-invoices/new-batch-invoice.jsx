import {
  transactionsT,
  transactionLabel,
  transactionName,
} from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
// New batch invoice page.

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgePercent,
  FileText,
  Percent,
  Paperclip,
  Search,
  Users,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import FormInput from '../../../../shared/ui/input';
import DateInput from '../../../../shared/ui/date-input';
import PageLoader from '../../../../shared/ui/page-loader';
import Table from '../../../../shared/ui/table';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import { toast } from '../../../../shared/lib/toast';
import { useCreateBatchInvoice } from '../shared/hooks/invoices.mutations';
import { invoicesKeys } from '../shared/hooks/invoices.keys';
import { getBatchByNumber } from '../shared/api/invoices-api';
import {
  getTodayDateInputValue,
  toDateInputValue,
} from '../shared/utils/mapInvoiceToFormValues';
import { formatCurrency, formatNumber } from '../shared/utils/format-currency';
import BatchAttachmentsTab from './batch-attachments-tab';
import ReturnBatchButton from '../../../master-data/batches/components/return-batch-button';
import BatchStatusBadge from '../../../master-data/batches/components/batch-status-badge';
import {
  DISCOUNT_SOURCE_OPTIONS,
  buildFinanceDiscountPayload,
  initializeDiscountRows,
  updateFinanceDiscount,
} from './batch-discounts';
const createEmptyBatchForm = () => ({
  batchID: null,
  batchNumber: '',
  supplierID: '',
  supplierName: '',
  batchAmount: 0,
  invoiceDate: '',
  dueDate: '',
  discounts: [],
  details: [],
  summary: null,
});
const toAmount = (value) => Number(value) || 0;
const validateBatchInvoice = (data) => {
  const errors = {};
  if (!(Number(data.batchID) > 0 || data.batchNumber?.trim())) {
    errors.batchNumber = transactionsT(
      'transactions:labels.batchNumberIsRequiredLoadTheBatchDetailsFirst'
    );
  }
  if (!data.supplierName?.trim()) {
    errors.supplierName = transactionsT(
      'transactions:labels.supplierDetailsAreUnavailableForThisBatch'
    );
  }
  for (const [field, label] of [
    ['invoiceDate', transactionsT('transactions:labels.invoiceDate')],
    ['dueDate', transactionsT('transactions:labels.dueDate')],
  ]) {
    if (!data[field] || !Number.isFinite(new Date(data[field]).getTime())) {
      errors[field] = transactionsT(
        'transactions:labels.isRequiredAndMustBeValid',
        {
          value1: label,
        }
      );
    }
  }
  if (!data.details.length) {
    errors.details = transactionsT(
      'transactions:labels.theBatchMustContainDetailsBeforeAnInvoiceCanBe'
    );
  } else if (
    data.details.some(
      (detail) =>
        !Number.isFinite(Number(detail.totalAmount)) ||
        Number(detail.totalAmount) < 0
    )
  ) {
    errors.details = transactionsT(
      'transactions:labels.batchDetailAmountsMustBeValidNonNegativeNumbers'
    );
  }
  return errors;
};
const DETAIL_AMOUNT_FIELDS = [
  'totalBeforeCopayment',
  'copayment',
  'paidByMember',
  'totalAfterCopayment',
  'totalAfterRevision',
  'earnedDiscount',
  'totalAmount',
];
const SUMMARY_FIELDS = ['claimsCount', ...DETAIL_AMOUNT_FIELDS];
const DETAIL_HEADERS = {
  get totalBeforeCopayment() {
    return transactionsT('transactions:labels.beforeCopayment');
  },
  get copayment() {
    return transactionsT('transactions:labels.copayment');
  },
  get paidByMember() {
    return transactionsT('transactions:labels.paidByCustomer');
  },
  get totalAfterCopayment() {
    return transactionsT('transactions:labels.afterCopayment');
  },
  get totalAfterRevision() {
    return transactionsT('transactions:labels.afterReview');
  },
  get earnedDiscount() {
    return transactionsT('transactions:labels.earnedDiscount');
  },
  get totalAmount() {
    return transactionsT('transactions:labels.net');
  },
};
const formatAmount = (value) =>
  formatNumber(value, {
    maximumFractionDigits: 2,
  });
const DetailTextCell = ({ children, className = '', title }) => {
  useTransactionTranslation('transactions');
  return (
    <div
      className={`line-clamp-2 wrap-break-word whitespace-normal ${className}`}
      title={title}
    >
      {children}
    </div>
  );
};
const DetailNumberCell = ({ children }) => {
  useTransactionTranslation('transactions');
  return <div className="whitespace-nowrap">{children}</div>;
};
const DETAIL_COLUMNS = [
  {
    get header() {
      return transactionsT('transactions:labels.customerCode');
    },
    key: 'clientCode',
    type: 'custom',
    render: (row) => (
      <DetailTextCell className="max-w-36 text-gray-600" title={row.clientCode}>
        {row.clientCode}
      </DetailTextCell>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.customerName');
    },
    key: 'clientName',
    type: 'custom',
    render: (row) => (
      <DetailTextCell
        className="min-w-32 max-w-[16rem] font-medium text-gray-900"
        title={row.clientName}
      >
        {row.clientName}
      </DetailTextCell>
    ),
  },
  {
    get header() {
      return transactionsT('transactions:labels.claims');
    },
    key: 'claimsCount',
    isSummary: true,
    type: 'custom',
    render: (row) => (
      <DetailNumberCell>{formatNumber(row.claimsCount)}</DetailNumberCell>
    ),
  },
  ...DETAIL_AMOUNT_FIELDS.map((key) => ({
    get header() {
      return DETAIL_HEADERS[key];
    },
    key,
    isSummary: true,
    type: 'custom',
    render: (row) => (
      <DetailNumberCell>{formatAmount(row[key])}</DetailNumberCell>
    ),
  })),
];
const mapBatchDetail = (detail) => ({
  batchDetailID: detail.batchDetailID ?? null,
  clientId: detail.clientId ?? detail.clientID ?? null,
  clientCode:
    (detail.clientCode ?? (detail.clientId ?? detail.clientID) != null)
      ? String(detail.clientId ?? detail.clientID)
      : '-',
  clientName:
    transactionName(detail, 'customerName') ||
    transactionName(detail, 'clientName') ||
    '-',
  claimsCount: toAmount(detail.claimsCount),
  totalBeforeCopayment: toAmount(detail.totalBeforeCopayment),
  copayment: toAmount(detail.copayment),
  paidByMember: toAmount(detail.paidByMember),
  totalAfterCopayment: toAmount(detail.totalAfterCopayment),
  totalAfterRevision: toAmount(detail.totalAfterRevision),
  earnedDiscount: toAmount(detail.earnedDiscount),
  totalAmount: toAmount(detail.totalAmount),
});
const sumDetails = (details) =>
  SUMMARY_FIELDS.reduce(
    (acc, field) => ({
      ...acc,
      [field]: details.reduce(
        (sum, detail) => sum + toAmount(detail[field]),
        0
      ),
    }),
    {}
  );
const resolveSummary = (summary, details) => {
  const hasServerSummary =
    summary && SUMMARY_FIELDS.some((field) => summary[field] != null);
  if (!hasServerSummary) {
    return details.length > 0 ? sumDetails(details) : null;
  }
  return SUMMARY_FIELDS.reduce(
    (acc, field) => ({
      ...acc,
      [field]: toAmount(summary[field]),
    }),
    {}
  );
};
const buildDetailsFooter = (summary) => (visibleColumns) => {
  if (!summary) {
    return null;
  }
  const cells = [];
  let labelSpan = 0;
  visibleColumns.forEach((col) => {
    if (col.isSummary) {
      if (labelSpan > 0) {
        cells.push({
          type: 'label',
          colSpan: labelSpan,
        });
        labelSpan = 0;
      }
      cells.push({
        type: 'value',
        value: formatAmount(summary[col.key]),
      });
      return;
    }
    labelSpan += 1;
  });
  if (labelSpan > 0) {
    cells.push({
      type: 'label',
      colSpan: labelSpan,
    });
  }
  return (
    <tr>
      {cells.map((cell, index) =>
        cell.type === 'label' ? (
          <td
            key={`label-${index}`}
            colSpan={cell.colSpan}
            className="p-3 text-center bg-main text-white text-base font-medium"
          >
            {transactionsT('transactions:labels.total')}
          </td>
        ) : (
          <td
            key={`value-${index}`}
            className="bg-main text-white text-base font-medium p-3 text-center"
          >
            {cell.value}
          </td>
        )
      )}
    </tr>
  );
};
const TABS = [
  {
    key: 'info',
    get label() {
      return transactionsT('transactions:labels.batchInformation');
    },
    icon: FileText,
  },
  {
    key: 'details',
    get label() {
      return transactionsT('transactions:labels.batchDetails');
    },
    icon: Users,
    countKey: 'details',
  },
  {
    key: 'discounts',
    get label() {
      return transactionsT('transactions:labels.discounts');
    },
    icon: Percent,
    countKey: 'discounts',
  },
  {
    key: 'attachments',
    get label() {
      return transactionsT('transactions:labels.attachments');
    },
    icon: Paperclip,
  },
];
const mapBatchToFormData = (batch) => {
  const details = (batch.clients ?? batch.details ?? []).map(mapBatchDetail);
  const providerValue = batch.providerId ?? batch.supplierID;
  const summary = resolveSummary(batch.summary, details);
  const bases = {
    netAmount:
      summary?.totalAmount ??
      details.reduce((sum, detail) => sum + toAmount(detail.totalAmount), 0),
    beforeCopayment:
      summary?.totalBeforeCopayment ??
      details.reduce(
        (sum, detail) => sum + toAmount(detail.totalBeforeCopayment),
        0
      ),
  };
  // Match finance discount types to the corresponding batch percentages.
  const financePercentages = {
    1: batch.adminFees,
    2: batch.taxes,
  };
  const discounts = initializeDiscountRows(
    batch.batchDiscounts,
    batch.isEligibleForDiscounts
  ).map((row) => {
    if (!row.isFinance) return row;
    const percentage = financePercentages[row.type];
    if (percentage == null || percentage === '') return row;
    return updateFinanceDiscount(row, 'percentage', String(percentage), bases);
  });
  return {
    batchID: batch.batchID ?? null,
    batchNumber: String(batch.batchNumber ?? ''),
    supplierID: providerValue ? String(providerValue) : '',
    supplierName: batch.supplierName ?? '',
    batchAmount: toAmount(batch.amount ?? summary?.totalBeforeCopayment),
    invoiceDate: getTodayDateInputValue(),
    dueDate: toDateInputValue(batch.dueDate),
    discounts,
    details,
    summary,
  };
};
const DiscountsTab = ({ discounts, onDiscountChange }) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const withIndex = discounts.map((discount, index) => ({
    ...discount,
    index,
  }));
  const batchDiscounts = withIndex.filter((discount) => !discount.isFinance);
  const financeDiscounts = withIndex.filter((discount) => discount.isFinance);
  if (discounts.length === 0) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-gray-300 bg-gray-50/60 px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-gray-400">
            <BadgePercent size={22} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              {transactionT('labels.noDiscounts')}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {transactionT('labels.noDiscountsHaveBeenAddedToThisBatchYet')}
            </p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto  space-y-10">
      <section
        aria-label={transactionT('labels.batchDiscounts')}
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-main bg-main px-5 py-3.5">
          <div className="flex items-center gap-3">
            {/* <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <FileText size={17} aria-hidden="true" />
             </span> */}
            <div>
              <h3 className="text-sm font-bold text-white">
                {transactionT('labels.batchDiscounts')}
              </h3>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-4">
          {batchDiscounts.map((discount) => (
            <div
              key={transactionLabel(discount.discountType)}
              className="group rounded-xl border border-gray-200 bg-linear-to-b from-gray-50/80 to-white px-4 py-3 transition-colors hover:border-sky-200"
            >
              <p
                className="truncate text-xs font-medium text-gray-500"
                title={transactionLabel(discount.discountType)}
              >
                {transactionLabel(discount.discountType)}
              </p>
              <p className="mt-1 text-lg font-bold text-gray-900 tabular-nums">
                {formatCurrency(toAmount(discount.amount))}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-label={transactionT('labels.financeDiscounts')}
        className="overflow-hidden rounded-2xl border border-primary/20 bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-main bg-main px-5 py-3.5">
          <div className="flex items-center gap-3">
            {/* <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
              <Percent size={17} aria-hidden="true" />
             </span> */}
            <div>
              <h3 className="text-sm font-bold text-white">
                {transactionT('labels.financeDiscounts')}
              </h3>
            </div>
          </div>
        </div>
        <div className="space-y-4 bg-linear-to-b from-primary/2 to-white p-5">
          {financeDiscounts.map((discount) => (
            <div
              key={transactionLabel(discount.discountType)}
              className="rounded-xl border border-gray-200 bg-white p-4 focus-within:border-primary/40"
            >
              <h4 className="mb-3 text-sm font-bold text-gray-900">
                {transactionLabel(discount.discountType)}
              </h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormInput
                  label={transactionT('labels.rate')}
                  aria-label={transactionT('labels.rate345', {
                    value1: transactionLabel(discount.discountType),
                  })}
                  type="number"
                  min="0"
                  step="any"
                  value={discount.percentage}
                  inputClass="py-2.5 tabular-nums"
                  onChange={(event) =>
                    onDiscountChange(
                      discount.index,
                      'percentage',
                      event.target.value
                    )
                  }
                />
                <FormInput
                  label={transactionT('labels.discountAmount')}
                  aria-label={transactionT('labels.amount347', {
                    value1: transactionLabel(discount.discountType),
                  })}
                  type="number"
                  min="0"
                  step="any"
                  value={discount.amount}
                  inputClass="py-2.5 tabular-nums font-semibold"
                  onChange={(event) =>
                    onDiscountChange(
                      discount.index,
                      'amount',
                      event.target.value
                    )
                  }
                  placeholder="0.00"
                />
                <FormInput
                  as="select"
                  label={transactionT('labels.calculationBasis')}
                  aria-label={transactionT('labels.calculationBasisFor', {
                    value1: transactionLabel(discount.discountType),
                  })}
                  value={discount.source}
                  inputClass="py-2.5"
                  onChange={(event) =>
                    onDiscountChange(
                      discount.index,
                      'source',
                      event.target.value
                    )
                  }
                >
                  {DISCOUNT_SOURCE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </FormInput>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
const NewBatchInvoicePage = ({ initialBatch = null, previewOnly = false }) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createBatchInvoiceMutation = useCreateBatchInvoice();
  const [batchNumberInput, setBatchNumberInput] = useState(() =>
    String(initialBatch?.batchNumber ?? '')
  );
  const [batchData, setBatchData] = useState(initialBatch);
  const [formData, setFormData] = useState(() =>
    initialBatch ? mapBatchToFormData(initialBatch) : createEmptyBatchForm()
  );
  const [isLoadingBatch, setIsLoadingBatch] = useState(false);
  const [batchLoadError, setBatchLoadError] = useState(null);
  const [activeTab, setActiveTab] = useState('info');
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const validationErrors = submitAttempted
    ? validateBatchInvoice(formData)
    : {};
  const isEligibleForDiscounts = batchData?.isEligibleForDiscounts !== false;
  const visibleTabs = isEligibleForDiscounts
    ? TABS
    : TABS.filter((tab) => tab.key !== 'discounts');
  const selectedTab =
    activeTab === 'discounts' && !isEligibleForDiscounts ? 'info' : activeTab;
  const attachments = Array.isArray(batchData?.attachments)
    ? batchData.attachments
    : [];
  const totalAmount = useMemo(
    () =>
      formData.summary
        ? formData.summary.totalAmount
        : formData.details.reduce(
            (sum, detail) => sum + (Number(detail.totalAmount) || 0),
            0
          ),
    [formData.details, formData.summary]
  );
  const batchDiscountAmount = useMemo(
    () =>
      (isEligibleForDiscounts ? formData.discounts : []).reduce(
        (sum, discount) =>
          sum + (!discount.isFinance ? Number(discount.amount) || 0 : 0),
        0
      ),
    [formData.discounts, isEligibleForDiscounts]
  );
  const financeDiscountAmount = useMemo(
    () =>
      (isEligibleForDiscounts ? formData.discounts : []).reduce(
        (sum, discount) =>
          sum + (discount.isFinance ? Number(discount.amount) || 0 : 0),
        0
      ),
    [formData.discounts, isEligibleForDiscounts]
  );
  const netAmount = Math.max(totalAmount - financeDiscountAmount, 0);
  const handleLoadBatch = async (event) => {
    event.preventDefault();
    if (isLoadingBatch) return;
    const normalizedBatchNumber = batchNumberInput.trim();
    if (!normalizedBatchNumber) {
      toast.error(transactionT('labels.enterTheBatchNumberFirst'));
      return;
    }
    setIsLoadingBatch(true);
    setSubmitAttempted(false);
    setBatchData(null);
    setFormData(createEmptyBatchForm());
    setActiveTab('info');
    setBatchLoadError(null);
    try {
      const response = await queryClient.fetchQuery({
        queryKey: invoicesKeys.batch(normalizedBatchNumber),
        queryFn: () => getBatchByNumber(normalizedBatchNumber),
        staleTime: 0,
        retry: false,
      });
      const batch =
        response && Object.hasOwn(response, 'data') ? response.data : response;
      if (
        !batch ||
        typeof batch !== 'object' ||
        (!batch.batchNumber && !(Number(batch.batchID) > 0))
      ) {
        setBatchLoadError({
          type: 'not-found',
          batchNumber: normalizedBatchNumber,
        });
        return;
      }
      const nextFormData = mapBatchToFormData(batch);
      setBatchData(batch);
      setFormData(nextFormData);
      setBatchNumberInput(String(batch.batchNumber ?? normalizedBatchNumber));
      toast.success(transactionT('labels.batchDetailsLoaded'));
    } catch (error) {
      console.error('Error loading batch:', error);
      setBatchData(null);
      setFormData(createEmptyBatchForm());
      setBatchLoadError({
        type: error.response?.status === 404 ? 'not-found' : 'error',
        batchNumber: normalizedBatchNumber,
      });
    } finally {
      setIsLoadingBatch(false);
    }
  };
  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };
  const handleDiscountChange = (index, field, value) => {
    if (!isEligibleForDiscounts) return;
    setFormData((prev) => {
      if (!prev.discounts[index]?.isFinance) return prev;
      const discounts = [...prev.discounts];
      discounts[index] = updateFinanceDiscount(discounts[index], field, value, {
        netAmount: totalAmount,
        beforeCopayment:
          prev.summary?.totalBeforeCopayment ??
          prev.details.reduce(
            (sum, detail) => sum + toAmount(detail.totalBeforeCopayment),
            0
          ),
      });
      return {
        ...prev,
        discounts,
      };
    });
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (previewOnly || createBatchInvoiceMutation.isPending) return;
    setSubmitAttempted(true);
    const errors = validateBatchInvoice(formData);
    if (Object.keys(errors).length) {
      setActiveTab(
        Object.keys(errors).some((field) => field !== 'details')
          ? 'info'
          : 'details'
      );
      toast.error(Object.values(errors).join(transactionT('labels.separator')));
      return;
    }
    const payload = {
      batchNumber: formData.batchNumber,
      date: new Date(formData.invoiceDate).toISOString(),
      dueDate: new Date(formData.dueDate).toISOString(),
      totalAmount: Math.max(
        Number((totalAmount - financeDiscountAmount).toFixed(2)),
        0
      ),
      discount: buildFinanceDiscountPayload(
        formData.discounts,
        isEligibleForDiscounts
      ),
    };
    try {
      await createBatchInvoiceMutation.mutateAsync(payload);
      navigate('/batches-invoices');
    } catch (error) {
      console.error('Error creating batch invoice:', error);
    }
  };
  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <Breadcrumb
        items={[
          {
            label: initialBatch
              ? transactionT('labels.batches')
              : transactionT('labels.claimInvoices'),
            to: initialBatch ? '/batches' : '/batches-invoices',
          },
          {
            label: initialBatch
              ? transactionT('labels.batch', {
                  value1: initialBatch.batchNumber,
                })
              : transactionT('labels.createBatchInvoice'),
          },
        ]}
      />
      {previewOnly ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          {transactionT('labels.sampleBatchForAttachmentPreviewOnly')}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 rounded-2xl border border-main bg-main p-6 text-white md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-white">
                {initialBatch
                  ? transactionT('labels.batchDetails')
                  : transactionT('labels.createBatchInvoice')}
              </h1>
              {batchData && (
                <div aria-label={transactionT('labels.batchStatus')}>
                  <BatchStatusBadge
                    status={transactionLabel(batchData.status)}
                  />
                </div>
              )}
            </div>
            <p className="text-sm text-white/70">
              {transactionT(
                'labels.enterTheBatchNumberToLoadItsDetailsThenAdjust'
              )}
            </p>
          </div>
        </div>

        {!previewOnly ? (
          <form
            onSubmit={handleLoadBatch}
            noValidate
            className="flex w-full flex-col gap-3 md:w-auto md:flex-row"
          >
            <FormInput
              label={transactionT('labels.batchNumber')}
              required
              value={batchNumberInput}
              onChange={(event) => setBatchNumberInput(event.target.value)}
              placeholder={transactionT('labels.example3990')}
              containerClass="md:min-w-[420px] [&_label]:text-white"
              inputClass="bg-white text-gray-900"
            />

            <button
              type="submit"
              disabled={isLoadingBatch}
              className="mt-0 w-full flex items-center justify-center gap-2 rounded-xl bg-white/20 px-5 py-3 text-white hover:bg-white/30 disabled:opacity-60 md:self-end"
            >
              <Search size={16} />
              {isLoadingBatch
                ? transactionT('labels.loading')
                : transactionT('labels.download298')}
            </button>
          </form>
        ) : null}
      </div>

      {isLoadingBatch ? (
        <PageLoader label={transactionT('labels.loadingBatchDetails')} />
      ) : null}

      {!isLoadingBatch && batchLoadError ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center"
        >
          <Search size={40} className="text-gray-400" aria-hidden="true" />
          <h2 className="text-xl font-semibold text-gray-900">
            {batchLoadError.type === 'not-found'
              ? transactionT('labels.batchNotFound')
              : transactionT('labels.unableToLoadBatchDetails')}
          </h2>
          <p className="text-sm text-gray-600">
            {batchLoadError.type === 'not-found'
              ? transactionT(
                  'labels.noBatchWasFoundWithNumberCheckTheNumberAnd',
                  {
                    value1: batchLoadError.batchNumber,
                  }
                )
              : transactionT(
                  'labels.anErrorOccurredWhileLoadingTheBatchPleaseTryAgain'
                )}
          </p>
        </div>
      ) : null}

      {batchData ? (
        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          <div className="my-10 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
            {/* <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">عدد المطالبات</p>
              <p className="mt-2 text-lg font-semibold text-gray-900">
                {formatNumber(formData.summary?.claimsCount ?? 0)}
              </p>
             </div> */}

            {(batchData.financeBatchAmount ?? batchData.amount) != null && (
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-sm text-gray-500">
                  {batchData.financeBatchAmount != null
                    ? transactionT('labels.batchFinancialValue')
                    : transactionT('labels.batchValue')}
                </p>
                <p className="mt-2 text-lg font-semibold text-gray-900">
                  {formatCurrency(
                    batchData.financeBatchAmount ?? batchData.amount
                  )}
                </p>
              </div>
            )}

            {isEligibleForDiscounts && (
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-sm text-gray-500">
                  {transactionT('labels.claimDiscount')}
                </p>
                <p className="mt-2 text-lg font-semibold text-red-500">
                  {formatCurrency(batchDiscountAmount)}
                </p>
              </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">
                {transactionT('labels.detailsTotal')}
              </p>
              <p className="mt-2 text-lg font-semibold text-gray-900">
                {formatCurrency(totalAmount)}
              </p>
            </div>

            {isEligibleForDiscounts && (
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-sm text-gray-500">
                  {transactionT('labels.financeDiscount')}
                </p>
                <p className="mt-2 text-lg font-semibold text-red-500">
                  {formatCurrency(financeDiscountAmount)}
                </p>
              </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">
                {transactionT('labels.amountDue')}
              </p>
              <p className="mt-2 text-lg font-semibold text-primary">
                {formatCurrency(netAmount)}
              </p>
            </div>

            {batchData.agingPaidAmount != null && (
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-sm text-gray-500">
                  {transactionT('labels.amountPaid')}
                </p>
                <p className="mt-2 text-lg font-semibold text-gray-900">
                  {formatCurrency(batchData.agingPaidAmount)}
                </p>
              </div>
            )}

            {batchData.agingRemainingAmount != null && (
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-sm text-gray-500">
                  {transactionT('labels.amountRemaining')}
                </p>
                <p className="mt-2 text-lg font-semibold text-gray-900">
                  {formatCurrency(batchData.agingRemainingAmount)}
                </p>
              </div>
            )}
          </div>

          {batchData.invoiceID ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              {transactionT('labels.thisBatchIsAlreadyLinkedToInvoice')}{' '}
              <span className="font-semibold">{batchData.invoiceNumber}</span>.
            </div>
          ) : null}

          {Object.keys(validationErrors).length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
            >
              <p className="font-semibold">
                {transactionT(
                  'labels.completeTheRequiredDetailsBeforeCreatingTheInvoice'
                )}
              </p>
              <ul className="mt-2 list-inside list-disc space-y-1">
                {Object.entries(validationErrors).map(([field, message]) => (
                  <li key={field}>{message}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white">
            <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-4 pt-3">
              {visibleTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = selectedTab === tab.key;
                const count =
                  tab.key === 'attachments'
                    ? attachments.length
                    : tab.countKey
                      ? formData[tab.countKey].length
                      : null;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-t-lg px-4 py-2.5 text-base font-medium transition-colors ${isActive ? 'border-b-2 border-primary bg-primary/5 text-primary' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    <Icon size={16} />
                    {tab.label}
                    {count !== null ? (
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        {formatNumber(count)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              {selectedTab === 'info' ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <FormInput
                    label={transactionT('labels.batchNumber')}
                    required
                    error={validationErrors.batchNumber}
                    value={formData.batchNumber}
                    readOnly
                    className="bg-gray-50 text-gray-600"
                  />

                  <FormInput
                    label={transactionT('labels.supplier')}
                    required
                    error={validationErrors.supplierName}
                    value={formData.supplierName}
                    readOnly
                    className="bg-gray-50 text-gray-600"
                    placeholder={transactionT('labels.supplierName')}
                  />

                  <DateInput
                    label={transactionT('labels.batchDate')}
                    value={toDateInputValue(
                      batchData.batchDate ?? batchData.date
                    )}
                    readOnly
                  />

                  <DateInput
                    label={transactionT('labels.invoiceDate')}
                    required
                    error={validationErrors.invoiceDate}
                    value={formData.invoiceDate}
                    onChange={(event) =>
                      handleFieldChange('invoiceDate', event.target.value)
                    }
                  />

                  <DateInput
                    label={transactionT('labels.dueDate')}
                    required
                    error={validationErrors.dueDate}
                    value={formData.dueDate}
                    onChange={(event) =>
                      handleFieldChange('dueDate', event.target.value)
                    }
                  />
                </div>
              ) : null}

              {selectedTab === 'details' ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      {transactionT('labels.batchDetails')}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {transactionT(
                        'labels.customerDetailsAsReceivedFromTheBatch'
                      )}
                    </p>
                  </div>

                  <div className="rounded-x">
                    <Table
                      columns={
                        isEligibleForDiscounts
                          ? DETAIL_COLUMNS
                          : DETAIL_COLUMNS.filter(
                              (column) => column.key !== 'earnedDiscount'
                            )
                      }
                      data={formData.details}
                      footer={buildDetailsFooter(formData.summary)}
                      emptyMessage={transactionT('labels.noDetailsToDisplay')}
                    />
                  </div>
                </div>
              ) : null}

              {isEligibleForDiscounts && selectedTab === 'discounts' ? (
                <DiscountsTab
                  discounts={formData.discounts}
                  onDiscountChange={handleDiscountChange}
                />
              ) : null}
              {selectedTab === 'attachments' ? (
                <BatchAttachmentsTab attachments={attachments} />
              ) : null}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {initialBatch && !previewOnly ? (
              <ReturnBatchButton
                batchNumber={batchData.batchNumber}
                status={transactionLabel(batchData.status)}
                statusID={batchData.statusID ?? batchData.statusId}
                className="rounded-xl border border-gray-300 px-6 py-3 text-gray-700 hover:bg-gray-50"
              />
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(initialBatch ? '/batches' : '/batches-invoices')
                }
                className="rounded-xl border border-gray-300 px-6 py-3 text-gray-700"
              >
                {transactionT('labels.cancel')}
              </button>
            )}

            {!previewOnly ? (
              <button
                type="submit"
                disabled={createBatchInvoiceMutation.isPending}
                className="rounded-xl bg-primary px-6 py-3 text-white hover:bg-primary/90 disabled:opacity-60"
              >
                {createBatchInvoiceMutation.isPending
                  ? transactionT('labels.creatingInvoice')
                  : transactionT('labels.confirmAndCreateInvoice')}
              </button>
            ) : null}
          </div>
        </form>
      ) : null}
    </div>
  );
};
export default NewBatchInvoicePage;
