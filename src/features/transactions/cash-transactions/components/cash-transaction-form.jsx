import {
  transactionsT,
  transactionsDir,
  transactionName,
} from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import FormInput from '../../../../shared/ui/input';
import DateInput from '../../../../shared/ui/date-input';
import SearchableSelect from '../../../../shared/ui/searchable-select';
import AccountSearchSelect from '../../entries/components/account-search-select';
import Toggle from '../../../../shared/ui/toggle';
import useCostTree from '../../../accounting/tree/cost-tree/hooks/use-cost-tree';
import {
  useCreateCashTransaction,
  useUpdateCashTransaction,
} from '../hooks/cash-transactions.mutations';
const TRANSACTION_TYPES = [
  {
    value: 'Deposit',
    get label() {
      return transactionsT('transactions:labels.receiptVoucher');
    },
  },
  {
    value: 'Withdrawal',
    get label() {
      return transactionsT('transactions:labels.paymentVoucher');
    },
  },
];
const emptyEditDetail = {
  journalEntryDetailID: null,
  accountID: '',
  costCenterID: '',
  amount: '',
  debitAmount: '',
  creditAmount: '',
  descriptionAr: '',
  currencyID: '',
  exchangeRate: '',
  paymentPermit: '',
};
const getFinalNodes = (nodes = []) => {
  let finalNodes = [];
  nodes.forEach((node) => {
    if (node.isFinal) finalNodes.push(node);
    if (node.children?.length)
      finalNodes = finalNodes.concat(getFinalNodes(node.children));
  });
  return finalNodes;
};
const toDateInputValue = (value) => {
  if (!value) return '';
  return String(value).split('T')[0];
};
const getEditInitialDetails = (details = []) => {
  if (!details.length) {
    return [
      {
        ...emptyEditDetail,
        rowKey: 'initial-0',
      },
    ];
  }
  return details.map((detail, index) => ({
    rowKey: `initial-${index}`,
    journalEntryDetailID: detail.journalEntryDetailID ?? null,
    accountID: detail.accountID ? String(detail.accountID) : '',
    costCenterID: detail.costCenterID ? String(detail.costCenterID) : '',
    amount: detail.amount ?? '',
    debitAmount: detail.debitAmount ?? '',
    creditAmount: detail.creditAmount ?? '',
    descriptionAr: detail.descriptionAr ?? '',
    currencyID: detail.currencyID ? String(detail.currencyID) : '',
    exchangeRate: detail.exchangeRate ?? '',
    paymentPermit: detail.paymentPermit ?? '',
  }));
};
const normalizeCreateDetailPayload = (detail) => ({
  accountID: Number(detail.accountID),
  amount: Number(detail.amount),
  descriptionAr: detail.descriptionAr || '',
  paymentPermit: detail.paymentPermit || '',
});
const normalizeEditDetailPayload = (detail) => ({
  journalEntryDetailID: detail.journalEntryDetailID ?? null,
  accountID: Number(detail.accountID),
  costCenterID: detail.costCenterID ? Number(detail.costCenterID) : null,
  debitAmount: Number(detail.debitAmount) || 0,
  creditAmount: Number(detail.creditAmount) || 0,
  descriptionAr: detail.descriptionAr || '',
  descriptionEn: '',
  paymentPermit: detail.paymentPermit || '',
  currencyID: detail.currencyID ? Number(detail.currencyID) : null,
  exchangeRate: detail.exchangeRate === '' ? null : Number(detail.exchangeRate),
});
const getInitialValues = (defaultValues = {}) => ({
  transactionType: defaultValues.transactionType ?? 'Deposit',
  transactionDate: toDateInputValue(
    defaultValues.transactionDate || defaultValues.entryDate
  ),
  referenceNumber: defaultValues.referenceNumber ?? '',
  descriptionAr: defaultValues.descriptionAr ?? '',
  journalEntryID: defaultValues.journalEntryID ?? null,
  journalEntryNumber: defaultValues.journalEntryNumber ?? '',
  postImmediately: defaultValues.postImmediately ?? true,
  details: getEditInitialDetails(defaultValues.details),
});
const SelectField = ({
  value,
  onChange,
  options,
  placeholder = transactionsT('transactions:labels.select'),
  disabled = false,
  dropdownPosition = 'bottom',
}) => {
  useTransactionTranslation('transactions');
  return (
    <SearchableSelect
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder}
      disabled={disabled}
      dropdownPosition={dropdownPosition}
      className="disabled:bg-gray-100"
    />
  );
};
const CashTransactionForm = ({ defaultValues, mode = 'create' }) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  const createMutation = useCreateCashTransaction();
  const updateMutation = useUpdateCashTransaction();
  const { data: costTree = [] } = useCostTree();
  const isEditMode = mode === 'edit';
  const isCreateMode = mode === 'create';
  const costCenterOptions = getFinalNodes(costTree).map((center) => ({
    value: String(center.costCenterID),
    label: `${center.ccCode} - ${transactionName(center, 'name')}`,
  }));
  const [formData, setFormData] = useState(() =>
    getInitialValues(defaultValues)
  );
  const [showErrors, setShowErrors] = useState(false);
  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };
  const handleEditRowChange = (index, field, value) => {
    setFormData((prev) => {
      const details = [...prev.details];
      details[index] = {
        ...details[index],
        [field]: value,
      };
      return {
        ...prev,
        details,
      };
    });
  };
  const handleAddRow = () => {
    const detail = {
      ...emptyEditDetail,
      rowKey: crypto.randomUUID(),
    };
    setFormData((prev) => ({
      ...prev,
      details: [...prev.details, detail],
    }));
  };
  const handleRemoveRow = (rowKey) => {
    setFormData((prev) =>
      prev.details.length > 1
        ? {
            ...prev,
            details: prev.details.filter((row) => row.rowKey !== rowKey),
          }
        : prev
    );
  };
  const totalAmount = useMemo(
    () =>
      formData.details.reduce(
        (total, row) => total + (Number(row.amount) || 0),
        0
      ),
    [formData.details]
  );
  const editTotals = useMemo(
    () =>
      formData.details.reduce(
        (acc, row) => ({
          debit: acc.debit + (Number(row.debitAmount) || 0),
          credit: acc.credit + (Number(row.creditAmount) || 0),
        }),
        {
          debit: 0,
          credit: 0,
        }
      ),
    [formData.details]
  );
  const areDetailsValid =
    formData.details.length > 0 &&
    formData.details.every(
      (row) =>
        Number(row.accountID) > 0 &&
        Number.isFinite(Number(row.debitAmount)) &&
        Number.isFinite(Number(row.creditAmount)) &&
        Number(row.debitAmount) >= 0 &&
        Number(row.creditAmount) >= 0 &&
        ((Number(row.debitAmount) > 0 && Number(row.creditAmount) === 0) ||
          (Number(row.creditAmount) > 0 && Number(row.debitAmount) === 0))
    );
  const isEditValid =
    areDetailsValid &&
    editTotals.debit > 0 &&
    Math.abs(editTotals.debit - editTotals.credit) < 0.0001;
  const isCreateValid =
    formData.details.length > 0 &&
    formData.details.every(
      (row) =>
        Number(row.accountID) > 0 &&
        Number.isFinite(Number(row.amount)) &&
        Number(row.amount) > 0
    ) &&
    formData.transactionDate;
  const canSubmit = isCreateMode ? isCreateValid : isEditValid;
  const rowErrors = formData.details.map((row) => {
    const debit = Number(row.debitAmount);
    const credit = Number(row.creditAmount);
    return {
      account:
        Number(row.accountID) > 0
          ? ''
          : transactionT('labels.accountIsRequired'),
      amount: isCreateMode
        ? !Number.isFinite(Number(row.amount)) || Number(row.amount) <= 0
          ? transactionT('labels.enterAValidAmountGreaterThanZero')
          : ''
        : !Number.isFinite(debit) ||
            !Number.isFinite(credit) ||
            debit < 0 ||
            credit < 0
          ? transactionT('labels.enterAValidNonNegativeAmount')
          : !((debit > 0 && credit === 0) || (credit > 0 && debit === 0))
            ? transactionT(
                'labels.enterAPositiveAmountInEitherDebitOrCreditOnly'
              )
            : '',
    };
  });
  const validationMessages = [
    ...(isCreateMode && !formData.transactionDate
      ? [transactionT('labels.dateIsRequired')]
      : []),
    ...(formData.details.length === 0
      ? [transactionT('labels.addAtLeastOneTransactionDetail')]
      : []),
    ...rowErrors.flatMap((errors, index) =>
      Object.values(errors)
        .filter(Boolean)
        .map((message) =>
          transactionT('labels.row', {
            value1: index + 1,
            value2: message,
          })
        )
    ),
    ...(isEditMode && Math.abs(editTotals.debit - editTotals.credit) >= 0.0001
      ? [transactionT('labels.totalDebitAndCreditMustBeEqual')]
      : []),
  ];
  const handleSubmit = (event) => {
    event.preventDefault();
    setShowErrors(true);
    if (isCreateMode) {
      if (!isCreateValid) {
        return;
      }
      const payload = {
        transactionType: formData.transactionType,
        transactionDate: `${formData.transactionDate}T00:00:00`,
        descriptionAr: formData.descriptionAr || '',
        postImmediately: formData.postImmediately,
        details: formData.details.map(normalizeCreateDetailPayload),
      };
      createMutation.mutate(payload, {
        onSuccess: () => navigate('/cash-transactions'),
      });
      return;
    }
    if (!isEditValid) {
      return;
    }
    updateMutation.mutate(
      {
        id: formData.journalEntryID,
        journalEntryID: formData.journalEntryID,
        descriptionAr: formData.descriptionAr || '',
        descriptionEn: defaultValues?.descriptionEn || '',
        referenceNumber: formData.referenceNumber || '',
        details: formData.details.map(normalizeEditDetailPayload),
      },
      {
        onSuccess: () => navigate('/cash-transactions'),
      }
    );
  };
  return (
    <div className="space-y-4 p-4 md:space-y-6 md:p-6">
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:p-6">
        <ArrowLeft
          className="cursor-pointer text-gray-500 hover:text-gray-800"
          onClick={() => navigate(-1)}
        />
        <div>
          <h1 className="text-xl font-bold md:text-2xl">
            {isEditMode
              ? transactionT('labels.editCashTransaction')
              : transactionT('labels.createCashTransaction')}
          </h1>
          <p className="text-sm text-gray-600">
            {isCreateMode
              ? transactionT('labels.enterACashTransactionWithMultipleDetails')
              : transactionT('labels.viewAndEditTheTransactionAsAJournalEntry')}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:space-y-6 md:p-6"
      >
        <p className="text-sm text-gray-600">
          {transactionT('labels.fieldsMarkedWith')}{' '}
          <span className="text-red-500">*</span>{' '}
          {transactionT(
            'labels.areRequiredEnterAnAccountAndAPositiveAmountReceipt'
          )}
        </p>
        {showErrors && validationMessages.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <p className="font-semibold">
              {transactionT('labels.pleaseCorrectTheFollowingErrors')}
            </p>
            <ul className="list-inside list-disc">
              {validationMessages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {isEditMode ? (
            <FormInput
              label={transactionT('labels.transactionNumber')}
              value={formData.journalEntryNumber}
              readOnly
            />
          ) : (
            <FormInput
              as="select"
              label={transactionT('labels.transactionType')}
              value={formData.transactionType}
              onChange={(event) =>
                handleFieldChange('transactionType', event.target.value)
              }
            >
              {TRANSACTION_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </FormInput>
          )}

          <DateInput
            required
            error={
              showErrors && !formData.transactionDate
                ? transactionT('labels.dateIsRequired')
                : undefined
            }
            label={transactionT('labels.date')}
            value={formData.transactionDate}
            onChange={(event) =>
              handleFieldChange('transactionDate', event.target.value)
            }
            readOnly={isEditMode}
          />

          {isEditMode && (
            <FormInput
              label={transactionT('labels.referenceNumber')}
              value={formData.referenceNumber}
              onChange={(event) =>
                handleFieldChange('referenceNumber', event.target.value)
              }
            />
          )}
          <FormInput
            label={transactionT('labels.arabicDescription')}
            value={formData.descriptionAr}
            onChange={(event) =>
              handleFieldChange('descriptionAr', event.target.value)
            }
          />
        </div>

        {isCreateMode && (
          <Toggle
            label={transactionT('labels.postImmediately')}
            checked={formData.postImmediately}
            onChange={(e) =>
              handleFieldChange('postImmediately', e.target.checked)
            }
          />
        )}
        {
          <div className="space-y-4">
            <div
              className="flex items-center justify-between gap-3"
              dir={transactionsDir()}
            >
              <h2 className="text-lg font-semibold text-gray-900">
                {transactionT('labels.transactionDetails')}
              </h2>
              <button
                type="button"
                onClick={handleAddRow}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white"
              >
                <Plus size={16} />
                {transactionT('labels.addRow')}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full overflow-hidden rounded-lg border border-gray-200 text-sm">
                <thead className="bg-primary/90 text-white">
                  <tr>
                    <th className="p-3 text-start">
                      {transactionT('labels.account')}{' '}
                      <span className="text-red-200">*</span>
                    </th>
                    {isEditMode && (
                      <th className="p-3 text-start">
                        {transactionT('labels.costCenter')}
                      </th>
                    )}
                    <th className="p-3 text-start">
                      {formData.transactionType === 'Deposit'
                        ? transactionT('labels.receiptAuthorization')
                        : transactionT('labels.paymentAuthorization')}
                    </th>
                    <th className="p-3 text-start">
                      {transactionT('labels.arabicDescription')}
                    </th>
                    {isCreateMode ? (
                      <th className="p-3 text-start">
                        {transactionT('labels.amount')}{' '}
                        <span className="text-red-200">*</span>
                      </th>
                    ) : (
                      <>
                        <th className="p-3 text-start">
                          {transactionT('labels.debit')}
                        </th>
                        <th className="p-3 text-start">
                          {transactionT('labels.credit')}
                        </th>
                      </>
                    )}
                    <th className="p-3 text-start">
                      {transactionT('labels.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {formData.details.map((row, index) => (
                    <tr key={row.rowKey} className="border border-gray-200">
                      <td className="min-w-[220px] p-2">
                        <AccountSearchSelect
                          fitContent
                          error={
                            showErrors ? rowErrors[index].account : undefined
                          }
                          value={row.accountID}
                          onChange={(e) =>
                            handleEditRowChange(
                              index,
                              'accountID',
                              e.target.value
                            )
                          }
                        />
                      </td>

                      {isEditMode && (
                        <td className="min-w-[200px] p-2">
                          <SelectField
                            value={row.costCenterID}
                            onChange={(e) =>
                              handleEditRowChange(
                                index,
                                'costCenterID',
                                e.target.value
                              )
                            }
                            options={costCenterOptions}
                          />
                        </td>
                      )}
                      <td className="min-w-[200px] p-2">
                        <input
                          aria-label={
                            formData.transactionType === 'Deposit'
                              ? transactionT('labels.receiptAuthorization')
                              : transactionT('labels.paymentAuthorization')
                          }
                          value={row.paymentPermit}
                          onChange={(e) =>
                            handleEditRowChange(
                              index,
                              'paymentPermit',
                              e.target.value
                            )
                          }
                          className="w-full rounded-lg border border-gray-200 px-3 py-2"
                        />
                      </td>
                      <td className="min-w-[220px] p-2">
                        <input
                          type="text"
                          value={row.descriptionAr}
                          onChange={(e) =>
                            handleEditRowChange(
                              index,
                              'descriptionAr',
                              e.target.value
                            )
                          }
                          className="w-full rounded-lg border border-gray-200 px-3 py-2"
                        />
                      </td>

                      {isCreateMode ? (
                        <td className="min-w-[160px] p-2">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            aria-label={transactionT('labels.amountRow', {
                              value1: index + 1,
                            })}
                            aria-required="true"
                            aria-invalid={
                              showErrors && Boolean(rowErrors[index].amount)
                            }
                            value={row.amount}
                            onChange={(e) =>
                              handleEditRowChange(
                                index,
                                'amount',
                                e.target.value
                              )
                            }
                            className="w-full rounded-lg border border-gray-200 px-3 py-2"
                          />
                          {showErrors && rowErrors[index].amount && (
                            <p className="mt-1 text-sm text-red-500">
                              {rowErrors[index].amount}
                            </p>
                          )}
                        </td>
                      ) : (
                        <>
                          <td className="min-w-[140px] p-2">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              aria-label={transactionT('labels.debitRow', {
                                value1: index + 1,
                              })}
                              aria-invalid={
                                showErrors && Boolean(rowErrors[index].amount)
                              }
                              value={row.debitAmount}
                              onChange={(e) =>
                                handleEditRowChange(
                                  index,
                                  'debitAmount',
                                  e.target.value
                                )
                              }
                              className="w-full rounded-lg border border-gray-200 px-3 py-2"
                            />
                          </td>

                          <td className="min-w-[140px] p-2">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              aria-label={transactionT('labels.creditRow', {
                                value1: index + 1,
                              })}
                              aria-invalid={
                                showErrors && Boolean(rowErrors[index].amount)
                              }
                              value={row.creditAmount}
                              onChange={(e) =>
                                handleEditRowChange(
                                  index,
                                  'creditAmount',
                                  e.target.value
                                )
                              }
                              className="w-full rounded-lg border border-gray-200 px-3 py-2"
                            />
                            {showErrors && rowErrors[index].amount && (
                              <p className="mt-1 text-sm text-red-500">
                                {rowErrors[index].amount}
                              </p>
                            )}
                          </td>
                        </>
                      )}
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.rowKey)}
                          disabled={formData.details.length === 1}
                          aria-label={transactionT('labels.deleteRow', {
                            value1: index + 1,
                          })}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              className={`rounded-lg p-3 text-sm ${canSubmit ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
            >
              {canSubmit
                ? isCreateMode
                  ? transactionT('labels.transactionDataIsValid')
                  : transactionT('labels.entryIsBalanced')
                : isCreateMode
                  ? transactionT(
                      'labels.enterAnAccountAValidAmountAndTheTransactionDate'
                    )
                  : transactionT(
                      'labels.entryIsUnbalancedOrRequiredDataIsMissing'
                    )}
              {isCreateMode ? (
                <span className="ms-3">
                  {transactionT('labels.totalAmount', {
                    value1: totalAmount.toFixed(2),
                  })}
                </span>
              ) : (
                <>
                  <span className="ms-3">
                    {transactionT('labels.totalDebit', {
                      value1: editTotals.debit.toFixed(2),
                    })}
                  </span>
                  <span className="ms-3">
                    {transactionT('labels.totalCredit', {
                      value1: editTotals.credit.toFixed(2),
                    })}
                  </span>
                </>
              )}
            </div>
          </div>
        }

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/cash-transactions')}
            className="rounded-lg border border-gray-300 px-6 py-2 text-gray-700"
          >
            {transactionT('labels.back')}
          </button>

          <button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            className="rounded-lg bg-primary px-6 py-2 text-white disabled:opacity-50"
          >
            {isEditMode
              ? transactionT('labels.saveChanges')
              : transactionT('labels.saveTransaction')}
          </button>
        </div>
      </form>
    </div>
  );
};
export default CashTransactionForm;
