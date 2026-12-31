import {
  settingName,
  settingAccountName,
  accountSettingsMessage,
} from './account-settings-i18n.js';
import { useTranslation as useAccountSettingsTranslation } from 'react-i18next';
import { useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, Search } from 'lucide-react';
import { useDebounce } from '../../../shared/lib/use-debounce';
import {
  searchSettingAccounts,
  validateSettingAccount,
} from './company-account-settings.api';
import {
  accountId,
  accountLabel,
  settingsErrorMessage,
} from './company-account-settings.utils';
const SettingAccountPicker = ({
  setting,
  selected,
  disabled,
  onChange,
  onValidationChange,
}) => {
  const { t: managementT } = useAccountSettingsTranslation('accountSettings');
  const id = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [validating, setValidating] = useState(false);
  const selecting = useRef(false);
  const [selectionError, setSelectionError] = useState('');
  const query = useDebounce(search.trim(), 400);
  const results = useQuery({
    queryKey: [
      'company-account-settings',
      'accounts',
      query,
      setting.accountType,
    ],
    queryFn: ({ signal }) =>
      searchSettingAccounts(query, setting.accountType, signal),
    enabled: open && !disabled && query.length > 0,
  });
  const select = async (account) => {
    if (disabled || selecting.current) return;
    selecting.current = true;
    onValidationChange(true);
    setValidating(true);
    setSelectionError('');
    try {
      const approved = await validateSettingAccount(account, setting);
      onChange(approved);
      setOpen(false);
      setSearch('');
    } catch (error) {
      setSelectionError(settingsErrorMessage(error));
    } finally {
      selecting.current = false;
      onValidationChange(false);
      setValidating(false);
    }
  };
  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={disabled || validating}
        aria-label={managementT('labels.chooseAccount', {
          value1: settingName(setting),
        })}
        aria-expanded={open && !disabled}
        aria-controls={`${id}-search`}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2 text-start text-sm text-gray-700 hover:border-primary/50 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500"
      >
        <span className="min-w-0 break-words">
          {selected
            ? accountLabel(selected)
            : managementT('labels.selectAnAccountFromTheChartOfAccounts')}
        </span>
        <ChevronDown size={16} className="shrink-0" aria-hidden="true" />
      </button>
      {open && !disabled && (
        <div
          id={`${id}-search`}
          className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
          }}
        >
          <label
            htmlFor={`${id}-query`}
            className="flex items-center gap-2 text-xs font-medium text-gray-600"
          >
            <Search size={14} aria-hidden="true" />
            {managementT('labels.searchByAccountNameOrCode')}
          </label>
          <input
            id={`${id}-query`}
            type="search"
            value={search}
            disabled={validating}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={managementT('labels.enterTheAccountNameOrCode')}
            className="min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <p className="text-xs text-gray-500">
            {managementT('labels.onlyActiveUnlockedAccountsAreShown', {
              value1: !setting.allowParent
                ? managementT(
                    'labels.theAccountMustBeAPostingAccountWithNoChildren'
                  )
                : '',
            })}
          </p>
          {search.trim() && (query !== search.trim() || results.isFetching) ? (
            <p role="status" className="text-sm text-gray-500">
              {managementT('labels.searching')}
            </p>
          ) : results.isError ? (
            <div role="alert" className="text-sm text-red-700">
              {settingsErrorMessage(
                results.error,
                managementT('labels.unableToSearchAccounts')
              )}{' '}
              <button
                type="button"
                className="underline"
                onClick={() => void results.refetch()}
              >
                {managementT('labels.retry')}
              </button>
            </div>
          ) : query && results.data?.length === 0 ? (
            <p className="text-sm text-gray-500">
              {managementT('labels.noSuitableAccountsMatchYourSearch')}
            </p>
          ) : (
            <ul
              className="max-h-60 space-y-1 overflow-y-auto"
              aria-label={managementT('labels.accountSearchResults')}
            >
              {(query === search.trim() ? (results.data ?? []) : []).map(
                (account) => (
                  <li key={accountId(account)}>
                    <button
                      type="button"
                      disabled={validating}
                      onClick={() => void select(account)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-start text-sm text-gray-900 hover:bg-primary/10 disabled:opacity-50"
                    >
                      <bdi className="font-semibold">{account.accountCode}</bdi>
                      <span className="mx-2">—</span>
                      {settingAccountName(account)}
                    </button>
                  </li>
                )
              )}
            </ul>
          )}
          {validating && (
            <p role="status" className="text-sm text-primary">
              {managementT('labels.validatingAccount')}
            </p>
          )}
          {selectionError && (
            <p role="alert" className="text-sm text-red-700">
              {accountSettingsMessage(selectionError)}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
export default SettingAccountPicker;
