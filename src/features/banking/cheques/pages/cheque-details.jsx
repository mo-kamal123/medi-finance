import { bankingT, bankingLabel, bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CreditCard,
  FileText,
  ListChecks,
  Paperclip,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import PageLoader from '../../../../shared/ui/page-loader';
import Dropdown from '../../../../shared/ui/dropdown';
import NormalSelect from '../../../../shared/ui/NormalSelect';
import {
  getChequeStatusAction,
  getChequeStatusClass,
} from '../utils/cheque-status';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import ChequeForm from '../components/cheque-form';
import ChequeAttachmentModal from '../components/cheque-attachment-modal';
import VoidChequeModal from '../components/void-cheque-modal';
import { isChequeVoided } from '../utils/void-cheque';
import { useCheque, useChequeStatuses } from '../hooks/cheques.queries';
import {
  useUpdateChequeStatus,
  useUpdateCheque,
  useVoidCheque,
} from '../hooks/cheques.mutations';
const TABS = [
  {
    key: 'info',
    get label() {
      return bankingT('banking:labels.chequeInformation');
    },
    icon: FileText,
  },
  {
    key: 'settings',
    get label() {
      return bankingT('banking:labels.propertiesAndNotes');
    },
    icon: Settings,
  },
];
const relatedEntries = (cheque) => {
  const defs = [
    {
      key: 'Receipt',
      get label() {
        return bankingT('banking:labels.receiptEntry');
      },
    },
    {
      key: 'Deposit',
      get label() {
        return bankingT('banking:labels.depositEntry');
      },
    },
    {
      key: 'Collected',
      get label() {
        return bankingT('banking:labels.collectionEntry');
      },
    },
    {
      key: 'Reversal',
      get label() {
        return bankingT('banking:labels.returnEntry');
      },
    },
  ];
  return defs
    .map((def) => {
      const id = cheque?.[`journalEntryID_${def.key}`];
      const number = cheque?.[`journalEntryNumber_${def.key}`];
      return {
        type: def.label,
        id,
        number,
        isPosted: cheque?.isPosted ?? false,
        postedAt: cheque?.postedAt,
      };
    })
    .filter((entry) => entry.id);
};
const EntryStatusBadge = ({ isPosted }) => {
  const { t: bankT } = useBankingTranslation('banking');
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${isPosted ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}
    >
      {isPosted ? bankT('labels.posted') : bankT('labels.unposted')}
    </span>
  );
};
const EntriesModal = ({ open, onClose, entries }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-lg font-bold text-gray-900">
            {bankT('labels.entriesLinkedToTheCheque')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-4">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-gray-400">
              <ListChecks size={32} />
              <p className="text-sm">
                {bankT('labels.noEntriesAreLinkedToThisCheque')}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(`/entries/${entry.id}`);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-start transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
                      <ListChecks size={16} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        {entry.number ||
                          bankT('labels.entry', {
                            value1: entry.id,
                          })}
                      </div>
                      <div className="text-xs text-gray-500">{entry.type}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <EntryStatusBadge isPosted={entry.isPosted} />
                    <ArrowRight size={16} className="text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
const ChequeDetails = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const { id } = useParams();
  const { data, isLoading, refetch } = useCheque(id);
  const rawType = String(
    data?.transactionType ?? data?.type ?? data?.chequeType ?? ''
  );
  const chequeType = rawType === 'PAYMENT' || rawType === '1' ? 1 : 0;
  const {
    data: statuses = [],
    isLoading: isStatusesLoading,
    isError: isStatusesError,
  } = useChequeStatuses(chequeType, Boolean(data));
  const { mutate: updateCheque, isPending } = useUpdateCheque();
  const { mutate: updateStatus, isPending: isStatusUpdating } =
    useUpdateChequeStatus();
  const [activeTab, setActiveTab] = useState('info');
  const [entriesOpen, setEntriesOpen] = useState(false);
  const [attachmentOpen, setAttachmentOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnStatus, setReturnStatus] = useState(null);
  const [returnReason, setReturnReason] = useState('');
  const [voidOpen, setVoidOpen] = useState(false);
  const voidMutation = useVoidCheque();
  const returnButtonRef = useRef(null);
  const statusOptions = useMemo(
    () =>
      (Array.isArray(statuses) ? statuses : [])
        .map((s) => ({
          value: String(s.id ?? s.Id ?? s.statusID ?? s.statusId),
          label: s.NameAr || s.nameAr || s.Name || s.name || '',
        }))
        .filter(
          (option) =>
            Number.isInteger(Number(option.value)) && Number(option.value) > 0
        ),
    [statuses]
  );
  const currentStatusLabel =
    statusOptions.find(
      (option) =>
        option.value ===
        String(data?.statusID ?? data?.statusId ?? data?.status)
    )?.label ||
    data?.statusNameAr ||
    data?.status ||
    bankT('labels.unknownStatus');
  const currentStatusValue =
    statusOptions.find(
      (option) =>
        option.value ===
          String(data?.statusID ?? data?.statusId ?? data?.status) ||
        option.label === currentStatusLabel
    )?.value || '';
  const isVoided = isChequeVoided({
    ...data,
    statusNameAr: currentStatusLabel,
  });
  const requiresReason =
    returnStatus &&
    ['إرجاع', 'رفض'].includes(getChequeStatusAction(returnStatus.label));
  const isRejectAction =
    returnStatus && getChequeStatusAction(returnStatus.label) === 'رفض';
  const entries = data ? relatedEntries(data) : [];
  const handleStatusChange = useCallback(
    (statusID, reason) => {
      const targetStatus = statusOptions.find(
        (option) => option.value === String(statusID)
      );
      if (
        !targetStatus ||
        targetStatus.value === currentStatusValue ||
        isStatusUpdating ||
        isPending ||
        voidMutation.isPending ||
        isVoided
      )
        return;
      const needsReason = ['إرجاع', 'رفض'].includes(
        getChequeStatusAction(targetStatus.label)
      );
      if (needsReason && !reason?.trim()) return;
      updateStatus(
        {
          id: Number(id),
          statusID: Number(statusID),
          ...(needsReason
            ? {
                returnReason: reason.trim(),
              }
            : {}),
        },
        {
          onSuccess: () => {
            setReturnOpen(false);
            setReturnStatus(null);
            setReturnReason('');
            refetch();
          },
        }
      );
    },
    [
      id,
      updateStatus,
      refetch,
      isStatusUpdating,
      isPending,
      voidMutation.isPending,
      isVoided,
      statusOptions,
      currentStatusValue,
    ]
  );
  if (isLoading) {
    return <PageLoader label={bankT('labels.loadingChequeDetails')} />;
  }
  if (!data) {
    return (
      <div className="p-6 text-center text-gray-500">
        {bankT('labels.noDataAvailable')}
      </div>
    );
  }
  const handleEditSubmit = (formData) => {
    if (voidMutation.isPending) return;
    updateCheque(
      {
        id: Number(id),
        ...formData,
      },
      {
        onSuccess: () => refetch(),
      }
    );
  };
  const title =
    data.chequeNumber ||
    bankT('labels.cheque', {
      value1: id,
    });
  const partyName =
    bankingName(data, 'partyName') ||
    bankingName(data, 'customerName') ||
    bankingName(data, 'supplierName');
  const subtitleParts = [
    bankingName(data, 'bankName'),
    bankingLabel(bankingName(data, 'transactionTypeName')),
  ].filter(Boolean);
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: bankT('labels.cheques'),
            to: '/cheques',
          },
          {
            label: title,
          },
        ]}
      />

      {/* Header */}
      <div className="overflow-hidden rounded-2xl bg-linear-to-r from-primary to-primary/80">
        <div className="px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                <CreditCard size={20} />
              </div>
              <div className="min-w-0">
                <h1 className="break-words text-xl font-bold text-white">
                  {title}
                </h1>
                {(partyName || subtitleParts.length > 0) && (
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/80">
                    {[partyName, ...subtitleParts]
                      .filter(Boolean)
                      .map((part, index) => (
                        <span
                          key={index}
                          className="inline-flex min-w-0 items-center gap-2"
                        >
                          {index > 0 && (
                            <span aria-hidden="true" className="text-white/40">
                              •
                            </span>
                          )}
                          <span className="break-words">{part}</span>
                        </span>
                      ))}
                  </div>
                )}
              </div>
            </div>
            <span
              className={
                'inline-flex max-w-[45%] shrink-0 items-center rounded-full px-2.5 py-1 text-center text-xs font-semibold ' +
                getChequeStatusClass(currentStatusLabel)
              }
            >
              {bankingLabel(currentStatusLabel)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-white/20 px-4 py-2.5 sm:px-5">
          {!isVoided && (
            <div
              className="flex w-full items-center gap-2 sm:w-auto"
              ref={returnButtonRef}
            >
              <span className="shrink-0 text-xs font-medium text-white">
                {bankT('labels.chequeStatus')}
              </span>
              <NormalSelect
                containerClass="min-w-0 flex-1 sm:w-48 sm:flex-none"
                inputClass="min-h-10 py-1.5"
                aria-label={bankT('labels.chequeStatus')}
                value={currentStatusValue}
                options={statusOptions.map((option) => ({
                  ...option,
                  label: bankingLabel(option.label),
                }))}
                placeholder={
                  isStatusesLoading
                    ? bankT('labels.loadingStatuses')
                    : bankingLabel(currentStatusLabel)
                }
                onChange={(event) => {
                  const selected = statusOptions.find(
                    (option) => option.value === event.target.value
                  );
                  if (!selected || selected.value === currentStatusValue)
                    return;
                  setReturnReason('');
                  if (
                    ['إرجاع', 'رفض'].includes(
                      getChequeStatusAction(selected.label)
                    )
                  ) {
                    setReturnStatus(selected);
                    setReturnOpen(true);
                  } else {
                    setReturnOpen(false);
                    setReturnStatus(null);
                    handleStatusChange(selected.value);
                  }
                }}
                disabled={
                  isStatusesLoading ||
                  isStatusesError ||
                  !statusOptions.length ||
                  isStatusUpdating ||
                  isPending ||
                  voidMutation.isPending
                }
                error={
                  isStatusesError
                    ? bankT('labels.unableToLoadChequeStatuses')
                    : undefined
                }
              />
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 sm:ms-auto">
            <button
              type="button"
              onClick={() => setAttachmentOpen(true)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Paperclip size={16} />
              {bankT('labels.attachments')}
              <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-white/15 px-1 text-xs tabular-nums">
                {data.attachment ? 1 : 0}
              </span>
            </button>
            {/* Entries button */}
            <button
              type="button"
              onClick={() => setEntriesOpen(true)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ListChecks size={16} />
              {bankT('labels.entries')}
              <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-white/15 px-1 text-xs tabular-nums">
                {entries.length}
              </span>
            </button>
            {!isVoided && (
              <div className="sm:ms-1 sm:border-s sm:border-white/20 sm:ps-3">
                <button
                  type="button"
                  disabled={
                    isStatusUpdating || isPending || voidMutation.isPending
                  }
                  onClick={() => {
                    setReturnOpen(false);
                    voidMutation.reset();
                    setVoidOpen(true);
                  }}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-600 px-3 py-1.5 text-sm font-bold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50"
                >
                  <X size={16} />
                  {bankT('labels.voidCheque371')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dropdown
        isOpen={returnOpen && Boolean(requiresReason)}
        onClose={() => {
          if (!isStatusUpdating) setReturnOpen(false);
        }}
        anchorRef={returnButtonRef}
        width={320}
      >
        <form
          className="space-y-4 p-3"
          onSubmit={(event) => {
            event.preventDefault();
            handleStatusChange(returnStatus?.value, returnReason);
          }}
        >
          <div>
            <h2 className="text-sm font-bold text-gray-900">
              {isRejectAction
                ? bankT('labels.rejectCheque')
                : bankT('labels.returnCheque')}
            </h2>
            <label
              htmlFor="cheque-return-reason"
              className="mb-2 mt-3 block text-sm font-medium text-gray-700"
            >
              {isRejectAction
                ? bankT('labels.rejectionReason')
                : bankT('labels.returnReason')}{' '}
              <span className="text-red-600">*</span>
            </label>
            <textarea
              id="cheque-return-reason"
              value={returnReason}
              onChange={(event) => setReturnReason(event.target.value)}
              placeholder={
                isRejectAction
                  ? bankT('labels.enterTheRejectionReason')
                  : bankT('labels.enterTheReturnReason')
              }
              required
              autoFocus
              disabled={isStatusUpdating}
              rows={3}
              className="w-full resize-y rounded-lg border border-gray-200 p-3 text-sm text-gray-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-60"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={isStatusUpdating}
              onClick={() => setReturnOpen(false)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 disabled:opacity-60"
            >
              {bankT('labels.cancel')}
            </button>
            <button
              type="submit"
              disabled={isStatusUpdating || !returnReason.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isStatusUpdating && (
                <RefreshCw size={14} className="animate-spin" />
              )}
              {isStatusUpdating
                ? bankT('labels.saving')
                : isRejectAction
                  ? bankT('labels.rejectCheque')
                  : bankT('labels.returnCheque')}
            </button>
          </div>
        </form>
      </Dropdown>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-4 pt-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-t-lg px-4 py-2.5 text-base font-medium transition-colors ${isActive ? 'border-b-2 border-primary bg-primary/5 text-primary' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          <ChequeForm
            defaultValues={data}
            mode="edit"
            isPending={isPending || voidMutation.isPending}
            onSubmit={handleEditSubmit}
            activeTab={activeTab}
          />
        </div>
      </div>

      <EntriesModal
        open={entriesOpen}
        onClose={() => setEntriesOpen(false)}
        entries={entries}
      />
      <VoidChequeModal
        key={id}
        open={voidOpen}
        cheque={{
          ...data,
          chequeID: data.chequeID ?? Number(id),
        }}
        mutation={voidMutation}
        onClose={() => setVoidOpen(false)}
      />
      {attachmentOpen && (
        <ChequeAttachmentModal
          chequeId={id}
          chequeNumber={title}
          attachment={data.attachment}
          onClose={() => setAttachmentOpen(false)}
        />
      )}
    </div>
  );
};
export default ChequeDetails;
