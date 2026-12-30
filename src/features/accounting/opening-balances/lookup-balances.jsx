import { accountingName } from '../accounting-i18n.js';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  accountId,
  isGeneralAccount,
  isCashAccount,
} from './opening-balances.utils';
import {
  getFinalAccounts,
  getOpeningBankAccounts,
} from './opening-balances.api';
import { QueryState } from './opening-balance-ui';
import BalanceGrid from './balance-grid';
const LookupBalances = ({ tab, drafts, onChange, disabled }) => {
  const { t } = useTranslation('accounting');
  const accounts = useQuery({
    queryKey: ['opening-balances', 'final-accounts'],
    queryFn: ({ signal }) => getFinalAccounts(signal),
    enabled: tab !== 'banks',
    staleTime: 60_000,
  });
  const banks = useQuery({
    queryKey: ['opening-balances', 'bank-accounts'],
    queryFn: ({ signal }) => getOpeningBankAccounts(signal),
    enabled: tab === 'banks',
    staleTime: 60_000,
  });
  const query = tab === 'banks' ? banks : accounts;
  const rows = (query.data ?? [])
    .filter((account) =>
      tab === 'general'
        ? isGeneralAccount(account)
        : tab === 'cash'
          ? isCashAccount(account) &&
            account.isActive !== false &&
            account.hasChildren !== true
          : account.isActive !== false
    )
    .map((account) => ({
      ...account,
      openingDebit: '',
      openingCredit: '',
      descriptionAr: '',
      accountID:
        tab === 'banks'
          ? (account.accountID ?? account.accountId)
          : accountId(account),
      label: accountingName(account) || accountingName(account, 'accountName'),
      ...(tab === 'banks'
        ? {
            bankAccountID:
              account.bankAccountID ?? account.bankAccountId ?? account.id,
          }
        : tab === 'cash'
          ? {
              cashAccountID:
                account.cashAccountID ??
                account.cashAccountId ??
                accountId(account),
            }
          : {}),
    }));
  return (
    <QueryState query={query}>
      <div className="space-y-4">
        <p className="text-sm text-gray-500">
          {tab === 'general'
            ? t(
                'accounting:messages.onlyActivePostingAccountsAreAvailableHereEnterCustomer'
              )
            : tab === 'cash'
              ? t(
                  'accounting:messages.onlyExistingCashAccountsExplicitlyIdentifiedByTheServer'
                )
              : t(
                  'accounting:messages.existingBankAccountsOnlyCurrencyAndExchangeRatesCome'
                )}
        </p>
        <BalanceGrid
          key={tab}
          rows={rows}
          drafts={drafts}
          onChange={onChange}
          disabled={disabled}
          bank={tab === 'banks'}
          general={tab === 'general'}
        />
        {tab === 'cash' && !rows.length && (
          <p className="text-sm text-amber-800">
            {t(
              'accounting:messages.theAccountListDidNotClearlyIdentifyCashAccounts'
            )}
          </p>
        )}
      </div>
    </QueryState>
  );
};
export default LookupBalances;
