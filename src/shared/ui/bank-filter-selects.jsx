import { useTranslation } from 'react-i18next';
import SearchableSelect from './searchable-select';
import { arabicReportValue } from '../utils/report-presentation';
import {
  useBanks,
  useAllBankAccounts,
} from '../../features/banking/banks/hooks/banks.queries';
import { useCurrencies } from '../../features/transactions/commercial-papers/hooks/commercial-papers.queries';

export const BankFilter = (props) => {
  const { t, i18n } = useTranslation('common');
  const { data = [], isLoading } = useBanks({ pageSize: 100 });
  return (
    <SearchableSelect
      {...props}
      placeholder={isLoading ? t('status.loading') : t('filters.allBanks')}
      options={data.map((bank) => ({
        value: String(bank.bankID ?? bank.bankId ?? bank.id),
        label:
          (i18n.resolvedLanguage === 'en'
            ? bank.bankNameEn || bank.nameEn
            : bank.bankNameAr || bank.nameAr) ||
          bank.bankNameAr ||
          bank.bankNameEn ||
          bank.nameAr ||
          bank.nameEn,
      }))}
    />
  );
};

export const BankAccountFilter = ({ bankId, selectedLabel, ...props }) => {
  const { t, i18n } = useTranslation('common');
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
        (i18n.resolvedLanguage === 'en'
          ? account.bankNameEn
          : account.bankNameAr) ||
          account.bankNameAr ||
          account.bankNameEn ||
          account.bankName,
        (i18n.resolvedLanguage === 'en'
          ? account.accountNameEn
          : account.accountNameAr) ||
          account.accountNameAr ||
          account.accountNameEn ||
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
      label: selectedLabel || t('filters.accountLabel', { id: props.value }),
    });
  return (
    <SearchableSelect
      {...props}
      placeholder={
        isLoading ? t('status.loading') : t('filters.allBankAccounts')
      }
      options={options}
    />
  );
};

export const CurrencyFilter = (props) => {
  const { t, i18n } = useTranslation('common');
  const { data = [] } = useCurrencies();
  return (
    <SearchableSelect
      {...props}
      placeholder={t('filters.allCurrencies')}
      options={data.map((currency) => ({
        value: String(currency.currencyID),
        label:
          (i18n.resolvedLanguage === 'en'
            ? currency.currencyNameEn || currency.currencyCode
            : currency.currencyNameAr) ||
          currency.currencyNameAr ||
          arabicReportValue(
            currency.currencyCode || currency.currencyNameEn,
            'currency'
          ),
      }))}
    />
  );
};
