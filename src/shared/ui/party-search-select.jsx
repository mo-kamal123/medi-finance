import { useTranslation } from 'react-i18next';
import {
  customerAccountPartyKey,
  matchesCustomerAccountParty,
} from '../../features/master-data/customers/utils/customer-account-parties.js';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { useDebounce } from '../lib/use-debounce';
import {
  getCustomers,
  getCustomerById,
  getCustomerAccounts,
  getCustomerPartiesFromAccounts,
} from '../../features/master-data/customers/api/customers.api';
import {
  getSuppliers,
  getSupplier,
} from '../../features/master-data/suppliers/api/suppliers.api';

const DROPDOWN_MAX_HEIGHT = 240;

// Supplier records use varying key names (supplierNameAr, providerNameAr,
// supplierName, providerName, ...) unlike customers (clientName) — resolve
// through every known variant so the name (not the id) is displayed.
const getEntityId = (entity, idKey) =>
  entity?.[idKey] ??
  entity?.providerId ??
  entity?.providerID ??
  entity?.id ??
  '';
const getEntityName = (
  entity,
  type,
  customerAccounts = false,
  language = 'ar'
) => {
  if (language === 'en') {
    const record = entity?.basicInfo ?? entity;
    const name = customerAccounts
      ? record?.accountNameEn
      : type === 'supplier'
        ? record?.supplierNameEn || record?.providerNameEn
        : record?.clientNameEn ||
          record?.customerNameEn ||
          record?.accountNameEn;
    if (name || record?.nameEn) return name || record.nameEn;
  }
  if (type === 'supplier' && !customerAccounts) {
    const supplier = entity?.basicInfo ?? entity;
    return (
      supplier?.supplierNameAr ||
      supplier?.providerNameAr ||
      supplier?.supplierName ||
      supplier?.providerName ||
      supplier?.supplierNameEn ||
      supplier?.providerNameEn ||
      supplier?.nameAr ||
      supplier?.name ||
      supplier?.nameEn ||
      ''
    );
  }
  return (
    entity?.clientName ||
    entity?.accountNameAr ||
    entity?.accountNameEn ||
    entity?.accountName ||
    entity?.supplierNameAr ||
    entity?.supplierNameEn ||
    entity?.supplierName ||
    entity?.providerNameAr ||
    entity?.providerNameEn ||
    entity?.providerName ||
    entity?.customerNameAr ||
    entity?.customerNameEn ||
    entity?.customerName ||
    entity?.nameAr ||
    entity?.nameEn ||
    entity?.name ||
    ''
  );
};

const PartySearchSelect = ({
  value,
  onChange,
  onBlur,
  disabled,
  error,
  type = 'customer',
  partyType = 'customer',
  placeholder,
  searchHint,
  selectedOption,
  customerStatus,
  customerAccounts = false,
  customerSearchSource = 'customers',
  customerPolicyID = null,
}) => {
  const { t, i18n } = useTranslation('common');
  const getName = (entity, entityType, accounts) =>
    getEntityName(entity, entityType, accounts, i18n.resolvedLanguage);
  const accountPartySearch =
    customerSearchSource === 'accounts' && !customerAccounts;
  const isCombined = type === 'all';
  const selectedType = isCombined ? partyType : type;
  const isCustomer = selectedType === 'customer';
  const resultType = (entity) => entity.__partyType || selectedType;
  const resultId = (entity) =>
    customerAccounts
      ? (entity.customerAccountCode ?? entity.accountCode ?? '')
      : getEntityId(
          entity,
          resultType(entity) === 'customer' ? 'customerID' : 'supplierID'
        );

  const [searchText, setSearchText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [lastSelected, setLastSelected] = useState(null);
  const wrapperRef = useRef(null);
  const portalRef = useRef(null);
  const inputRef = useRef(null);
  const [dropdownStyle, setDropdownStyle] = useState(null);
  const debouncedSearch = useDebounce(searchText, 700);

  const findCustomers =
    customerSearchSource === 'accounts'
      ? getCustomerPartiesFromAccounts
      : getCustomers;
  const searchFn = customerAccounts
    ? (params) => getCustomerAccounts(params).then((r) => r.items)
    : isCombined
      ? async (params) => {
          const [customers, suppliers] = await Promise.all([
            findCustomers({
              ...params,
              ...(customerStatus ? { status: customerStatus } : {}),
            }),
            getSuppliers(params),
          ]);
          return [
            ...customers.items.map((entity) => ({
              ...entity,
              __partyType: 'customer',
            })),
            ...suppliers.items.map((entity) => ({
              ...entity,
              __partyType: 'supplier',
            })),
          ];
        }
      : isCustomer
        ? (params) =>
            findCustomers({
              ...params,
              ...(customerStatus ? { status: customerStatus } : {}),
            }).then((r) => r.items)
        : (params) => getSuppliers(params).then((r) => r.items);
  const getByIdFn = isCustomer
    ? customerSearchSource === 'accounts'
      ? async (id) => {
          const { items } = await getCustomerPartiesFromAccounts({
            customerId: id,
          });
          return (
            items.find((item) =>
              matchesCustomerAccountParty(item, id, customerPolicyID)
            ) ?? null
          );
        }
      : getCustomerById
    : getSupplier;
  const selectedQueryKey = isCustomer
    ? customerSearchSource === 'accounts'
      ? 'customer-account-parties'
      : 'customers'
    : 'suppliers';
  const queryKey = customerAccounts
    ? 'customerAccounts'
    : isCombined
      ? 'parties'
      : selectedQueryKey;

  const idKey = customerAccounts
    ? 'accountCode'
    : isCustomer
      ? 'customerID'
      : 'supplierID';

  const {
    data: searchResults = [],
    isLoading: isSearching,
    isError: searchFailed,
    refetch: retrySearch,
  } = useQuery({
    queryKey: [
      queryKey,
      'search',
      debouncedSearch,
      customerStatus,
      customerSearchSource,
    ],
    queryFn: () => searchFn({ search: debouncedSearch, pageSize: 20 }),
    enabled: debouncedSearch.length > 0,
  });

  const selectedInResults = useMemo(
    () =>
      searchResults.find(
        (r) =>
          (!isCombined || r.__partyType === selectedType) &&
          String(
            customerAccounts
              ? (r.customerAccountCode ?? r.accountCode)
              : getEntityId(r, idKey)
          ) === String(value) &&
          (!accountPartySearch ||
            selectedType !== 'customer' ||
            matchesCustomerAccountParty(r, value, customerPolicyID))
      ),
    [
      searchResults,
      value,
      idKey,
      isCombined,
      selectedType,
      customerAccounts,
      accountPartySearch,
      customerPolicyID,
    ]
  );

  const suppliedName =
    String(selectedOption?.value) === String(value)
      ? selectedOption?.label?.trim() || ''
      : '';
  const lastSelectedName =
    lastSelected &&
    String(lastSelected.id) === String(value) &&
    lastSelected.type === selectedType &&
    (!accountPartySearch ||
      selectedType !== 'customer' ||
      String(lastSelected.customerPolicyID ?? '') ===
        String(customerPolicyID ?? ''))
      ? getName(lastSelected.entity, selectedType, customerAccounts) ||
        lastSelected.name
      : '';

  const { data: selectedEntity } = useQuery({
    queryKey:
      accountPartySearch && isCustomer
        ? [selectedQueryKey, value, customerPolicyID]
        : [selectedQueryKey, value],
    queryFn: async () => {
      const res = await getByIdFn(value);
      return res?.data ?? res;
    },
    enabled:
      !customerAccounts &&
      !!value &&
      !selectedInResults &&
      (!suppliedName || accountPartySearch) &&
      !lastSelectedName,
  });

  // Priority: live search hit → the name the user just picked → server
  // by-id fetch (edit mode). A truthy-but-nameless by-id response must never
  // shadow the confirmed selection, otherwise the input falls back to the id.
  const selectedName =
    getName(selectedInResults, selectedType, customerAccounts) ||
    lastSelectedName ||
    (accountPartySearch && isCustomer
      ? getName(selectedEntity, selectedType, customerAccounts) || suppliedName
      : suppliedName ||
        getName(selectedEntity, selectedType, customerAccounts));

  const displayLabel = selectedName || (value ? String(value) : '');
  const hasSelection = Boolean(value);

  useLayoutEffect(() => {
    if (!isOpen || !wrapperRef.current) return;

    const updatePosition = () => {
      if (!wrapperRef.current) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < DROPDOWN_MAX_HEIGHT + 8;

      setDropdownStyle({
        position: 'fixed',
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + 4 }
          : { top: rect.bottom + 4 }),
        left: Math.max(rect.left, 16),
        width: rect.width,
        maxHeight: DROPDOWN_MAX_HEIGHT,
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

  const handleSelect = (entity) => {
    const entityId = String(resultId(entity));
    const entityType = resultType(entity);
    const entityName = getName(entity, entityType, customerAccounts);
    onChange({
      target: {
        value: entityId,
        name: entityType === 'customer' ? 'customerID' : 'supplierID',
        partyType: entityType,
        entityName,
        customerPolicyID:
          entityType === 'customer' && accountPartySearch
            ? (entity.customerPolicyID ?? null)
            : null,
      },
    });
    setLastSelected({
      id: entityId,
      name: entityName,
      entity,
      type: entityType,
      customerPolicyID:
        entityType === 'customer' && accountPartySearch
          ? (entity.customerPolicyID ?? null)
          : null,
    });
    setSearchText('');
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange({
      target: {
        value: '',
        name: selectedType === 'customer' ? 'customerID' : 'supplierID',
        partyType: selectedType,
        entityName: '',
        customerPolicyID: null,
      },
    });
    setLastSelected(null);
    setSearchText('');
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="w-full">
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          ref={inputRef}
          type="text"
          value={isOpen ? searchText : displayLabel}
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
          placeholder={
            placeholder ||
            (isCombined
              ? t('search.party')
              : isCustomer
                ? t('search.customer')
                : t('search.supplier'))
          }
          disabled={disabled}
          dir={i18n.dir()}
          className={cn(
            'w-full rounded-lg border py-2 ps-10 placeholder:text-sm outline-none transition-colors',
            hasSelection ? 'pe-8' : 'pe-3',
            error ? 'border-red-500' : 'border-gray-200',
            disabled ? 'cursor-not-allowed bg-gray-100' : 'bg-white'
          )}
        />
        {hasSelection && !disabled ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label={t('actions.clearSelection')}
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
              dir={i18n.dir()}
              style={dropdownStyle}
              className="overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-md"
            >
              {debouncedSearch.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">
                  {searchHint ||
                    (isCombined
                      ? t('search.partyHint')
                      : isCustomer
                        ? t('search.customerHint')
                        : t('search.supplierHint'))}
                </div>
              ) : isSearching ? (
                <div className="p-3 text-sm text-gray-500">
                  {t('status.loading')}
                </div>
              ) : searchFailed ? (
                <div role="alert" className="p-3 text-sm text-red-700">
                  {t('errors.searchFailed')}{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => retrySearch()}
                  >
                    {t('actions.retry')}
                  </button>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">
                  {t('status.noResults')}
                </div>
              ) : (
                searchResults.map((entity) => {
                  const entityId = resultId(entity);
                  const entityType = resultType(entity);
                  const entityName = getName(
                    entity,
                    entityType,
                    customerAccounts
                  );
                  return (
                    <div
                      key={`${entityType}:${accountPartySearch && entityType === 'customer' ? customerAccountPartyKey(entity) : entityId}`}
                      onMouseDown={() => handleSelect(entity)}
                      className={cn(
                        'cursor-pointer border-b border-gray-100 p-3 last:border-b-0 hover:bg-gray-50',
                        entityType === selectedType &&
                          String(entityId) === String(value) &&
                          (!accountPartySearch ||
                            entityType !== 'customer' ||
                            matchesCustomerAccountParty(
                              entity,
                              value,
                              customerPolicyID
                            )) &&
                          'bg-primary/10'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-medium">
                        {entityName}
                        {isCombined && (
                          <span className="shrink-0 text-xs text-gray-500">
                            {t(
                              entityType === 'customer'
                                ? 'party.customer'
                                : 'party.supplier'
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>,
            document.body
          )
        : null}

      {error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null}
    </div>
  );
};

export default PartySearchSelect;
