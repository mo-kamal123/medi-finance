import { bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import FormInput from '../../../../shared/ui/input';
import SearchableSelect from '../../../../shared/ui/searchable-select';
import DateInput from '../../../../shared/ui/date-input';
import { getErrorMessage } from '../../../../shared/lib/toast';
import { useBankAccounts } from '../../banks/hooks/banks.queries';
import { useCurrencies } from '../../../transactions/commercial-papers/hooks/commercial-papers.queries';
import { useCreateBankReconciliation } from '../hooks/bank-reconciliations.mutations';
const EMPTY_ROW = {
  transactionDate: '',
  reference: '',
  externalReference: '',
  description: '',
  debit: '',
  credit: '',
  amount: '',
  balance: '',
};
const toNumberOrUndefined = (value) => {
  if (value === '' || value === null || value === undefined) return undefined;
  const num = Number(value);
  return Number.isNaN(num) ? undefined : num;
};
const ReconciliationCreateModal = ({ bankId, isOpen, onClose, onCreated }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const [form, setForm] = useState({
    bankAccountId: '',
    currencyId: '',
    fromDate: '',
    toDate: '',
    statementDate: '',
    statementBalance: '',
    bankStatementClosingBalance: '',
    notes: '',
  });
  const [rows, setRows] = useState([
    {
      ...EMPTY_ROW,
    },
  ]);
  const [formError, setFormError] = useState('');
  const { data: accountsRes = [] } = useBankAccounts(bankId);
  const { data: currencies = [] } = useCurrencies();
  const createMutation = useCreateBankReconciliation();
  const accounts = useMemo(
    () => (Array.isArray(accountsRes) ? accountsRes : []),
    [accountsRes]
  );
  const accountOptions = accounts.map((account) => ({
    value: String(account.bankAccountID ?? account.id),
    label:
      account.accountNumberWithBranch ||
      [account.accountNumber, bankingName(account, 'accountName')]
        .filter(Boolean)
        .join(' - ') ||
      String(account.bankAccountID ?? account.id),
  }));
  const currencyOptions = (Array.isArray(currencies) ? currencies : []).map(
    (c) => ({
      value: String(c.currencyID),
      label:
        bankingName(c, 'currencyName') || c.currencyNameEn || c.currencyCode,
    })
  );
  if (!isOpen) return null;
  const handleChange = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };
  const handleRowChange = (index, key, value) => {
    setRows((prev) =>
      prev.map((row, i) =>
        i === index
          ? {
              ...row,
              [key]: value,
            }
          : row
      )
    );
  };
  const handleAddRow = () =>
    setRows((prev) => [
      ...prev,
      {
        ...EMPTY_ROW,
      },
    ]);
  const handleRemoveRow = (index) =>
    setRows((prev) =>
      prev.length === 1 ? prev : prev.filter((_, i) => i !== index)
    );
  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.bankAccountId) {
      setFormError(bankT('labels.bankAccountIsRequired'));
      return;
    }
    const statementTransactions = rows
      .filter(
        (row) =>
          row.transactionDate ||
          row.reference ||
          row.externalReference ||
          row.description ||
          row.debit !== '' ||
          row.credit !== '' ||
          row.amount !== '' ||
          row.balance !== ''
      )
      .map((row) => ({
        transactionDate: row.transactionDate || undefined,
        reference: row.reference || undefined,
        externalReference: row.externalReference || undefined,
        description: row.description || undefined,
        debit: toNumberOrUndefined(row.debit),
        credit: toNumberOrUndefined(row.credit),
        amount: toNumberOrUndefined(row.amount),
        balance: toNumberOrUndefined(row.balance),
      }));
    const payload = {
      bankAccountId: Number(form.bankAccountId),
      currencyId: form.currencyId ? Number(form.currencyId) : undefined,
      fromDate: form.fromDate || undefined,
      toDate: form.toDate || undefined,
      statementDate: form.statementDate || undefined,
      statementBalance: toNumberOrUndefined(form.statementBalance),
      bankStatementClosingBalance: toNumberOrUndefined(
        form.bankStatementClosingBalance
      ),
      notes: form.notes || undefined,
      statementTransactions,
    };
    try {
      const created = await createMutation.mutateAsync(payload);
      const createdId =
        created?.id ?? created?.reconciliationId ?? created?.reconciliationID;
      onCreated?.(createdId ?? created);
      onClose();
      setForm({
        bankAccountId: '',
        currencyId: '',
        fromDate: '',
        toDate: '',
        statementDate: '',
        statementBalance: '',
        bankStatementClosingBalance: '',
        notes: '',
      });
      setRows([
        {
          ...EMPTY_ROW,
        },
      ]);
    } catch (error) {
      setFormError(
        getErrorMessage(error, bankT('labels.unableToCreateTheReconciliation'))
      );
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {bankT('labels.createBankReconciliation')}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {bankT(
                'labels.enterTheReconciliationPeriodAndStatementBalanceThenAddThe'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100"
          >
            {bankT('labels.close')}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SearchableSelect
              label={bankT('labels.bankAccount444')}
              value={form.bankAccountId}
              onChange={(e) => handleChange('bankAccountId', e.target.value)}
              options={accountOptions}
              placeholder={bankT('labels.selectAccount')}
            />
            <SearchableSelect
              label={bankT('labels.currency')}
              value={form.currencyId}
              onChange={(e) => handleChange('currencyId', e.target.value)}
              options={currencyOptions}
              placeholder={bankT('labels.selectCurrency')}
            />
            <div className="hidden md:block" />
            <DateInput
              label={bankT('labels.fromDate')}
              value={form.fromDate}
              onChange={(e) => handleChange('fromDate', e.target.value)}
            />
            <DateInput
              label={bankT('labels.toDate')}
              value={form.toDate}
              onChange={(e) => handleChange('toDate', e.target.value)}
            />
            <DateInput
              label={bankT('labels.statementDate')}
              value={form.statementDate}
              onChange={(e) => handleChange('statementDate', e.target.value)}
            />
            <FormInput
              label={bankT('labels.statementBalance')}
              type="number"
              value={form.statementBalance}
              onChange={(e) => handleChange('statementBalance', e.target.value)}
              placeholder="0"
            />
            <FormInput
              label={bankT('labels.bankStatementClosingBalance')}
              type="number"
              value={form.bankStatementClosingBalance}
              onChange={(e) =>
                handleChange('bankStatementClosingBalance', e.target.value)
              }
              placeholder="0"
            />
            <div className="md:col-span-1" />
          </div>

          <FormInput
            label={bankT('labels.notes')}
            as="textarea"
            value={form.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            placeholder={bankT('labels.optionalNotes')}
          />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-semibold text-gray-800">
                {bankT('labels.bankStatementTransactions')}
              </h4>
              <button
                type="button"
                onClick={handleAddRow}
                className="flex items-center gap-1 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-sm text-primary hover:bg-primary/10"
              >
                <Plus size={14} />
                {bankT('labels.addTransaction')}
              </button>
            </div>
            <p className="mb-3 text-xs text-gray-500">
              {bankT(
                'labels.debitMoneyLeavingTheBankCreditMoneyEnteringTheBank'
              )}
            </p>

            <div className="space-y-3">
              {rows.map((row, index) => (
                <div
                  key={index}
                  className="grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-gray-50/50 p-3 md:grid-cols-4"
                >
                  <DateInput
                    label={bankT('labels.transactionDate')}
                    value={row.transactionDate}
                    onChange={(e) =>
                      handleRowChange(index, 'transactionDate', e.target.value)
                    }
                  />
                  <FormInput
                    label={bankT('labels.reference')}
                    value={row.reference}
                    onChange={(e) =>
                      handleRowChange(index, 'reference', e.target.value)
                    }
                    placeholder={bankT('labels.reference')}
                  />
                  <FormInput
                    label={bankT('labels.externalReference')}
                    value={row.externalReference}
                    onChange={(e) =>
                      handleRowChange(
                        index,
                        'externalReference',
                        e.target.value
                      )
                    }
                    placeholder={bankT('labels.externalReference')}
                  />
                  <FormInput
                    label={bankT('labels.description')}
                    value={row.description}
                    onChange={(e) =>
                      handleRowChange(index, 'description', e.target.value)
                    }
                    placeholder={bankT('labels.transactionDescription')}
                  />
                  <FormInput
                    label={bankT('labels.debitOutgoing')}
                    type="number"
                    value={row.debit}
                    onChange={(e) =>
                      handleRowChange(index, 'debit', e.target.value)
                    }
                    placeholder="0"
                  />
                  <FormInput
                    label={bankT('labels.creditIncoming')}
                    type="number"
                    value={row.credit}
                    onChange={(e) =>
                      handleRowChange(index, 'credit', e.target.value)
                    }
                    placeholder="0"
                  />
                  <FormInput
                    label={bankT('labels.amount')}
                    type="number"
                    value={row.amount}
                    onChange={(e) =>
                      handleRowChange(index, 'amount', e.target.value)
                    }
                    placeholder={bankT(
                      'labels.positiveIncomingNegativeOutgoing'
                    )}
                  />
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <FormInput
                        label={bankT('labels.balance')}
                        type="number"
                        value={row.balance}
                        onChange={(e) =>
                          handleRowChange(index, 'balance', e.target.value)
                        }
                        placeholder="0"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(index)}
                      disabled={rows.length === 1}
                      className="mb-0.5 rounded-lg p-2.5 text-red-500 hover:bg-red-50 disabled:opacity-30"
                      title={bankT('labels.deleteTransaction')}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {formError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {formError}
            </div>
          ) : null}

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              {bankT('labels.cancel')}
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {createMutation.isPending
                ? bankT('labels.creating')
                : bankT('labels.createReconciliation')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default ReconciliationCreateModal;
