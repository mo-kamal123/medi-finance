import { bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Edit3, Plus, Trash2 } from 'lucide-react';
import PageLoader from '../../../../shared/ui/page-loader';
import ConfirmModal from '../../../../shared/ui/modal';
import BankAccountModal from './bank-account-modal';
import { useBankAccount, useBankAccounts } from '../hooks/banks.queries';
import { useDeleteBankAccount } from '../hooks/banks.mutations';
const normalizeCollection = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};
const BankAccountsPanel = ({ bankId }) => {
  const { t: bankT } = useBankingTranslation('banking');
  const navigate = useNavigate();
  const [modalMode, setModalMode] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { data: accountsResponse, isLoading } = useBankAccounts(bankId);
  const { data: accountDetails } = useBankAccount(selectedAccountId);
  const { mutate: deleteBankAccount } = useDeleteBankAccount(bankId);
  const accounts = useMemo(
    () => normalizeCollection(accountsResponse),
    [accountsResponse]
  );
  const openCreateModal = () => {
    setSelectedAccountId('');
    setModalMode('create');
  };
  const openEditModal = (accountId) => {
    setSelectedAccountId(String(accountId));
    setModalMode('edit');
  };
  const closeModal = () => {
    setModalMode(null);
    setSelectedAccountId('');
  };
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {bankT('labels.bankAccounts')}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {bankT('labels.accountsLinkedToThisBank')}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90"
        >
          <Plus size={16} />
          {bankT('labels.addAccount')}
        </button>
      </div>

      {isLoading ? (
        <PageLoader
          label={bankT('labels.loadingBankAccounts')}
          className="min-h-40"
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="min-w-full border-collapse text-sm">
            <thead className="bg-primary/90 text-white">
              <tr>
                <th className="p-3 text-start font-semibold">
                  {bankT('labels.accountNumber')}
                </th>
                <th className="p-3 text-start font-semibold">
                  {bankT('labels.accountName')}
                </th>
                <th className="p-3 text-start font-semibold">
                  {bankT('labels.currency')}
                </th>
                <th className="p-3 text-start font-semibold">
                  {bankT('labels.currentBalance')}
                </th>
                <th className="p-3 text-start font-semibold">
                  {bankT('labels.status')}
                </th>
                <th className="p-3 text-center font-semibold">
                  {bankT('labels.actions')}
                </th>
              </tr>
            </thead>
            <tbody>
              {accounts.length > 0 ? (
                accounts.map((account) => (
                  <tr
                    key={account.bankAccountID}
                    onClick={() => openEditModal(account.bankAccountID)}
                    className="cursor-pointer border-t border-gray-200 even:bg-gray-50/50 transition-colors hover:bg-gray-50"
                  >
                    <td className="p-3">{account.accountNumber || '-'}</td>
                    <td className="p-3">
                      {account.accountNumberWithBranch ||
                        bankingName(account, 'accountName') ||
                        account.accountNameEn ||
                        '-'}
                    </td>
                    <td className="p-3">
                      {bankingName(account, 'currencyName') ||
                        account.currencyNameEn ||
                        account.currencyCode ||
                        '-'}
                    </td>
                    <td className="p-3">{account.currentBalance ?? '-'}</td>
                    <td className="p-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${account.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
                      >
                        {account.isActive
                          ? bankT('labels.active')
                          : bankT('labels.inactive')}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-4 justify-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(
                              `/bank-statement?bankId=${bankId}&bankAccountId=${account.bankAccountID}`
                            );
                          }}
                          className="text-primary hover:text-primary/70"
                          title={bankT('labels.accountStatement')}
                        >
                          <BookOpen size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(account.bankAccountID);
                          }}
                          className="text-amber-600 hover:text-amber-600"
                          title={bankT('labels.edit')}
                        >
                          <Edit3 size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(account);
                          }}
                          className="text-red-500 hover:text-red-700"
                          title={bankT('labels.delete')}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-gray-400">
                    {bankT('labels.noAccountsAreLinkedToThisBank')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <BankAccountModal
        account={modalMode === 'edit' ? accountDetails || {} : {}}
        bankId={bankId}
        isOpen={modalMode !== null}
        isEditMode={modalMode === 'edit'}
        onClose={closeModal}
        onSaved={closeModal}
      />

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            setIsDeleting(true);
            deleteBankAccount(deleteTarget.bankAccountID, {
              onSettled: () => setIsDeleting(false),
            });
          }
          setDeleteTarget(null);
        }}
        isLoading={isDeleting}
        loadingText={bankT('labels.deleting')}
        title={bankT('labels.confirmAccountDeletion')}
        description={bankT('labels.deleteAccount', {
          value1: deleteTarget?.accountNumber,
        })}
        confirmText={bankT('labels.yesDelete')}
        cancelText={bankT('labels.cancel')}
      />
    </section>
  );
};
export default BankAccountsPanel;
