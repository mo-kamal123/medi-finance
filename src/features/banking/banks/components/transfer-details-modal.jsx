import { bankingT, bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Landmark,
  User,
  X,
  XCircle,
} from 'lucide-react';
import ConfirmModal from '../../../../shared/ui/modal';
import PageLoader from '../../../../shared/ui/page-loader';
import {
  formatCurrency,
  formatDate,
} from '../../../../shared/utils/formatters';
import { useBankTransfer } from '../hooks/banks.queries';
import {
  useApproveBankTransfer,
  useCancelBankTransfer,
} from '../hooks/banks.mutations';
const STATUS_LABELS = {
  get Draft() {
    return bankingT('banking:labels.draft');
  },
  get Posted() {
    return bankingT('banking:labels.approved');
  },
  get Reconciled() {
    return bankingT('banking:labels.reconciled');
  },
  get Cancelled() {
    return bankingT('banking:labels.cancelled');
  },
};
const TRANSFER_TYPE_LABELS = {
  get Internal() {
    return bankingT('banking:labels.internalTransfer');
  },
  get External() {
    return bankingT('banking:labels.externalTransfer');
  },
};
const PARTY_TYPE_LABELS = {
  get Customer() {
    return bankingT('banking:labels.customer');
  },
  get Supplier() {
    return bankingT('banking:labels.supplier');
  },
};
const Card = ({ title, children }) => {
  useBankingTranslation('banking');
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-5">
      {title ? (
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
          {title}
        </h3>
      ) : null}
      <div className="space-y-2">{children}</div>
    </div>
  );
};
const DetailRow = ({ label, value, ltr }) => {
  useBankingTranslation('banking');
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl px-4 py-1">
      <span className="text-sm text-gray-500">{label}</span>
      <span
        className="text-sm font-medium text-gray-900"
        dir={ltr ? 'ltr' : undefined}
      >
        {value || '-'}
      </span>
    </div>
  );
};
const TransferDetailsModal = ({ open, transferId, onClose }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [approveOpen, setApproveOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const { data, isLoading, isError } = useBankTransfer(
    open ? transferId : null
  );
  const { mutate: approveTransfer, isPending: approving } =
    useApproveBankTransfer();
  const { mutate: cancelTransfer, isPending: cancelling } =
    useCancelBankTransfer();
  if (!open) return null;
  const isApprovable =
    data?.status !== 'Posted' &&
    data?.status !== 'Reconciled' &&
    data?.status !== 'Cancelled';
  const isCancellable = data?.status !== 'Cancelled';
  const handleApprove = () => {
    if (!data) return;
    approveTransfer(data.bankTransferID);
    setApproveOpen(false);
  };
  const handleCancel = () => {
    if (!data) return;
    cancelTransfer({
      id: data.bankTransferID,
      cancelReason,
    });
    setCancelReason('');
    setCancelOpen(false);
  };
  const content = () => {
    if (isLoading) {
      return (
        <div className="flex min-h-75 items-center justify-center">
          <PageLoader label={bankT('labels.loadingTransferDetails')} />
        </div>
      );
    }
    if (isError || !data) {
      return (
        <div className="flex min-h-75 flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-gray-500">
            {bankT('labels.unableToLoadTransferDetails')}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-semibold text-primary underline"
          >
            {bankT('labels.close')}
          </button>
        </div>
      );
    }
    const typeLabel =
      TRANSFER_TYPE_LABELS[data.transferType] ||
      data.transferTypeName ||
      data.transferType;
    const statusLabel =
      STATUS_LABELS[data.status] || data.statusName || data.status;
    const destinationName =
      data.transferType === 'Internal'
        ? bankingName(data, 'toBankName') || '-'
        : `${PARTY_TYPE_LABELS[data.partyType] || data.partyType || bankT('labels.party')}${data.partyName ? ` - ${data.partyName}` : ''}`;
    return (
      <>
        <div className="space-y-4 p-5">
          {/* Header payment card */}
          <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-primary via-primary/85 to-primary/60 p-6 text-white shadow-lg">
            {/* decorative glows */}
            <div className="pointer-events-none absolute -end-20 -top-20 h-56 w-56 rounded-full bg-white/10" />
            {/* <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-white/5" /> */}
            <div className="pointer-events-none absolute -start-10 -bottom-16 h-40 w-40 rounded-full bg-black/10" />

            <div className="relative flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{typeLabel}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${data.status === 'Posted' ? 'bg-emerald-400 text-emerald-950 shadow' : data.status === 'Cancelled' ? 'bg-red-500 text-white shadow' : data.status === 'Draft' ? 'bg-gray-100 text-gray-700' : 'bg-white/15 text-white'}`}
                >
                  {statusLabel}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-white/10 p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                  title={bankT('labels.close')}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* amount centered */}
            <div className="relative mt-5 text-center">
              <div className="text-[11px] font-medium uppercase tracking-widest text-white/70">
                {bankT('labels.amount')}
              </div>
              <div
                className="mt-1 text-4xl font-black tracking-tight text-white drop-shadow-[0_2px_16px_rgba(255,255,255,0.35)]"
                dir="ltr"
              >
                {formatCurrency(data.amount)}
              </div>
              <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-white/30" />
            </div>

            <div className="relative mt-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-white/70">
                  {bankT('labels.transferNumber')}
                </div>
                <div
                  dir="ltr"
                  className="truncate text-sm font-semibold tracking-[0.18em] text-white"
                >
                  {data.transferNumber}
                </div>
              </div>
              <div className="shrink-0 text-end">
                <div className="text-[11px] text-white/70">
                  {bankT('labels.transferDate')}
                </div>
                <div className="text-sm font-semibold">
                  {formatDate(data.transferDate)}
                </div>
              </div>
            </div>
          </div>

          {/* Transfer path */}
          <div className="rounded-3xl border border-gray-200 bg-white p-5">
            <div className="flex items-stretch gap-3">
              <div
                role="group"
                aria-label={bankT('labels.fromAccount163', {
                  value1: bankingName(data, 'fromBankName') || '-',
                  value2: data.bankAccountName || '-',
                })}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3.5"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Landmark size={19} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-gray-500">
                    {bankT('labels.fromAccount')}
                  </div>
                  <div
                    title={bankingName(data, 'fromBankName') || '-'}
                    className="truncate text-sm font-semibold text-gray-900"
                  >
                    {bankingName(data, 'fromBankName') || '-'}
                  </div>
                  <div
                    title={data.bankAccountName || '-'}
                    className="truncate text-xs text-gray-400"
                  >
                    {data.bankAccountName}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-center">
                <ArrowLeft size={18} className="text-gray-400" />
              </div>

              <div
                role="group"
                aria-label={`${data.transferType === 'Internal' ? bankT('labels.toAccount') : bankT('labels.to')}: ${destinationName}${data.toBankAccountName ? ` - ${data.toBankAccountName}` : ''}`}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3.5"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                  {data.transferType === 'Internal' ? (
                    <Landmark size={19} />
                  ) : (
                    <User size={19} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-gray-500">
                    {data.transferType === 'Internal'
                      ? bankT('labels.toAccount')
                      : bankT('labels.to')}
                  </div>
                  <div
                    title={destinationName}
                    className="truncate text-sm font-semibold text-gray-900"
                  >
                    {destinationName}
                  </div>
                  {data.toBankAccountName ? (
                    <div
                      title={data.toBankAccountName}
                      className="truncate text-xs text-gray-400"
                    >
                      {data.toBankAccountName}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Operation details */}
          <Card>
            <DetailRow
              label={bankT('labels.journalEntry')}
              value={
                data.journalEntryID ? (
                  <span className="inline-flex items-center gap-2" dir="ltr">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/entries/${data.journalEntryID}`)
                      }
                      title={bankT('labels.viewEntryDetails')}
                      className="text-main inline-flex cursor-pointer font-semibold justify-center items-center gap-2"
                    >
                      <ExternalLink size={15} />
                      {data.journalEntryNumber ||
                        bankT('labels.entry', {
                          value1: data.journalEntryID,
                        })}
                    </button>
                  </span>
                ) : (
                  '-'
                )
              }
            />
            <DetailRow
              label={bankT('labels.description')}
              value={data.descriptionAr}
            />
            {data.cancelReason ? (
              <DetailRow
                label={bankT('labels.cancellationReason')}
                value={data.cancelReason}
              />
            ) : null}
          </Card>
          {/* Actions */}
          <div className="flex gap-3">
            {isApprovable ? (
              <button
                type="button"
                onClick={() => setApproveOpen(true)}
                disabled={approving}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-50"
              >
                <CheckCircle2 size={16} />
                {approving
                  ? bankT('labels.approving')
                  : bankT('labels.approveTransfer')}
              </button>
            ) : null}
            {isCancellable ? (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                disabled={cancelling}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
              >
                <XCircle size={16} />
                {cancelling
                  ? bankT('labels.cancelling')
                  : bankT('labels.cancelTransfer')}
              </button>
            ) : null}
          </div>
        </div>

        <ConfirmModal
          isOpen={approveOpen}
          onClose={() => setApproveOpen(false)}
          onConfirm={handleApprove}
          title={bankT('labels.approveTransfer')}
          description={bankT('labels.approveTransfer170', {
            value1: data.transferNumber,
          })}
          confirmText={bankT('labels.yesApprove')}
          cancelText={bankT('labels.cancel')}
          isLoading={approving}
          loadingText={bankT('labels.approving')}
          confirmClassName="bg-emerald-600 hover:bg-emerald-700"
        />

        <ConfirmModal
          isOpen={cancelOpen}
          onClose={() => {
            if (!cancelling) {
              setCancelOpen(false);
              setCancelReason('');
            }
          }}
          onConfirm={handleCancel}
          title={bankT('labels.cancelTransfer')}
          description={bankT(
            'labels.cancelTransferACancellationReasonIsRequired',
            {
              value1: data.transferNumber,
            }
          )}
          confirmText={bankT('labels.yesCancel')}
          cancelText={bankT('labels.goBack')}
          isLoading={cancelling}
          loadingText={bankT('labels.cancelling')}
          disabled={!cancelReason.trim()}
        >
          <textarea
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder={bankT('labels.cancellationReason')}
            rows={3}
            className="mt-3 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-900 outline-none transition-colors focus:border-primary focus:bg-white"
          />
        </ConfirmModal>
      </>
    );
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overflow-y-auto">{content()}</div>
      </div>
    </div>
  );
};
export default TransferDetailsModal;
