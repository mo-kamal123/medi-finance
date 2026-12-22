import SearchableSelect from './searchable-select';
import { arabicReportValue } from '../utils/report-presentation';
import {
  useBanks,
  useAllBankAccounts,
} from '../../features/banking/banks/hooks/banks.queries';
import { useCurrencies } from '../../features/transactions/commercial-papers/hooks/commercial-papers.queries';

export const BankFilter = (props) => {
  const { data = [], isLoading } = useBanks({ pageSize: 100 });
  return (
    <SearchableSelect
      {...props}
      placeholder={isLoading ? 'جاري التحميل...' : 'كل البنوك'}
      options={data.map((bank) => ({
        value: String(bank.bankID ?? bank.bankId ?? bank.id),
        label: bank.bankNameAr || bank.bankNameEn || bank.nameAr,
      }))}
    />
  );
};

export const BankAccountFilter = ({ bankId, selectedLabel, ...props }) => {
  const { data = [], isLoading } = useAllBankAccounts();
  const accounts = Array.isArray(data)
    ? data
    : ([data?.items, data?.data].find(Array.isArray) ?? []);
  const options = accounts
    .filter(
      (account) =>
        !bankId || String(account.bankID ?? account.bankId) === String(bankId)
    )
    .map((account) => ({
      value: String(
        account.bankAccountID ?? account.bankAccountId ?? account.id
      ),
      label: [
        account.bankNameAr || account.bankName,
        account.accountNameAr ||
          account.accountName ||
          account.accountNumber ||
          String(account.bankAccountID ?? account.bankAccountId ?? account.id),
      ]
        .filter(Boolean)
        .join(' — '),
    }));
  if (
    props.value &&
    !options.some((option) => option.value === String(props.value))
  )
    options.unshift({
      value: String(props.value),
      label: selectedLabel || `الحساب ${props.value}`,
    });
  return (
    <SearchableSelect
      {...props}
      placeholder={isLoading ? 'جاري التحميل...' : 'كل الحسابات البنكية'}
      options={options}
    />
  );
};

export const CurrencyFilter = (props) => {
  const { data = [] } = useCurrencies();
  return (
    <SearchableSelect
      {...props}
      placeholder="كل العملات"
      options={data.map((currency) => ({
        value: String(currency.currencyID),
        label:
          currency.currencyNameAr ||
          arabicReportValue(
            currency.currencyCode || currency.currencyNameEn,
            'currency'
          ),
      }))}
    />
  );
};
