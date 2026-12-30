import { useTranslation } from 'react-i18next';
import { accountingName } from '../../../accounting/accounting-i18n.js';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { cn } from '../../../../shared/lib/cn';
import { useDebounce } from '../../../../shared/lib/use-debounce';
import {
  getAccountById,
  searchAccounts,
} from '../../../accounting/tree/accouts-tree/api/accounts-tree';

const getAccountId = (account) => account.id ?? account.accountID;

const AccountSearchSelect = ({
  value,
  onChange,
  onBlur,
  disabled,
  error,
  fitContent = false,
  allowLocked = false,
  unlockedOnly = false,
  placeholder: placeholderProp,
  searchHint: searchHintProp,
}) => {
  const { t, i18n } = useTranslation('accounting');
  const placeholder = placeholderProp ?? t('picker.searchByCode');
  const searchHint = searchHintProp ?? t('picker.hint');
  const [searchText, setSearchText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const portalRef = useRef(null);
  const inputRef = useRef(null);
  const [dropdownStyle, setDropdownStyle] = useState(null);
  const debouncedSearch = useDebounce(searchText, 700);

  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: ['accounts', 'search', debouncedSearch],
    queryFn: () => searchAccounts({ searchText: debouncedSearch }),
    enabled: debouncedSearch.length > 0,
  });

  const visibleResults = useMemo(
    () =>
      unlockedOnly
        ? searchResults.filter((account) => account.lockedInJournal === false)
        : searchResults,
    [searchResults, unlockedOnly]
  );

  const selectedInResults = useMemo(
    () => searchResults.find((r) => String(getAccountId(r)) === String(value)),
    [searchResults, value]
  );

  const { data: selectedAccount } = useQuery({
    queryKey: ['account', value],
    queryFn: () => getAccountById(value),
    enabled: !!value && !selectedInResults,
  });

  const displayAccount = selectedInResults || selectedAccount;

  const displayLabel = displayAccount
    ? `${displayAccount.accountCode} - ${accountingName(displayAccount)}`
    : value || '';

  useLayoutEffect(() => {
    if (!isOpen || !wrapperRef.current) return;

    const updatePosition = () => {
      if (!wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      setDropdownStyle({
        position: 'fixed',
        top: Math.min(rect.bottom + 4, window.innerHeight - 16),
        left: Math.max(rect.left, 8),
        width: rect.width,
        zIndex: 9999,
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    const timer = setTimeout(() => inputRef.current?.focus(), 0);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e) => {
      const insideWrapper = wrapperRef.current?.contains(e.target);
      const insidePortal = portalRef.current?.contains(e.target);
      if (!insideWrapper && !insidePortal) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isOpen]);

  const handleSelect = (account) => {
    if (unlockedOnly && account.lockedInJournal !== false) return;
    if (!allowLocked && account.lockedInJournal) return;
    onChange({
      target: { value: String(getAccountId(account)), name: 'accountID' },
    });
    setSearchText(account.accountCode || '');
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange({ target: { value: '', name: 'accountID' } });
    setSearchText('');
    setIsOpen(false);
  };

  const lockedError =
    !allowLocked && displayAccount?.lockedInJournal ? t('picker.locked') : null;

  return (
    <div
      ref={wrapperRef}
      className={fitContent ? 'w-max min-w-full' : 'w-full'}
    >
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          ref={inputRef}
          type="text"
          value={isOpen ? searchText : displayLabel}
          size={
            fitContent
              ? Math.max(
                  String(isOpen ? searchText : displayLabel).length + 8,
                  24
                )
              : undefined
          }
          onChange={(e) => {
            setSearchText(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
            if (value && !displayLabel) setSearchText(String(value));
          }}
          onBlur={(event) => {
            onBlur?.(event);
          }}
          placeholder={placeholder}
          disabled={disabled}
          dir={i18n.dir()}
          className={cn(
            'rounded-lg border py-2 ps-10 outline-none transition-colors',
            fitContent ? 'w-auto min-w-full' : 'w-full',
            displayAccount ? 'pe-8' : 'pe-3',
            error || lockedError ? 'border-red-500' : 'border-gray-200',
            disabled ? 'cursor-not-allowed bg-gray-100' : 'bg-white'
          )}
        />
        {displayAccount && !disabled ? (
          <button
            type="button"
            aria-label={t('picker.clear')}
            onClick={handleClear}
            className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={14} />
          </button>
        ) : null}
      </div>

      {isOpen && !disabled && dropdownStyle
        ? createPortal(
            <div
              ref={portalRef}
              style={dropdownStyle}
              className="z-9999 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg"
            >
              {debouncedSearch.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">{searchHint}</div>
              ) : isSearching ? (
                <div className="p-3 text-sm text-gray-500">
                  {t('common:status.loading')}
                </div>
              ) : visibleResults.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">
                  {t('table:noResults')}
                </div>
              ) : (
                visibleResults.map((account) => {
                  const isLocked = !!account.lockedInJournal;
                  const blocked = !allowLocked && isLocked;
                  return (
                    <div
                      key={getAccountId(account)}
                      onMouseDown={() => handleSelect(account)}
                      className={cn(
                        'border-b border-gray-100 p-3 last:border-b-0',
                        blocked
                          ? 'cursor-not-allowed hover:bg-white'
                          : 'cursor-pointer hover:bg-gray-50',
                        String(getAccountId(account)) === String(value) &&
                          'bg-primary/10'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-medium">
                          {account.accountCode}
                        </div>
                        {isLocked ? (
                          <span className="shrink-0 rounded bg-red-200 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">
                            {t('labels.locked')}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-xs text-gray-600">
                        {accountingName(account)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>,
            document.body
          )
        : null}

      {lockedError ? (
        <p className="mt-1 text-xs text-red-500">{lockedError}</p>
      ) : error ? (
        <p className="mt-1 text-xs text-red-500">{error}</p>
      ) : null}
    </div>
  );
};

export default AccountSearchSelect;
