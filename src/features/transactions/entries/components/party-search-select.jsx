import { transactionsDir, transactionName } from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { cn } from '../../../../shared/lib/cn';
import { useDebounce } from '../../../../shared/lib/use-debounce';
import {
  getCustomers,
  getCustomerById,
} from '../../../master-data/customers/api/customers.api';
import {
  getSuppliers,
  getSupplier,
} from '../../../master-data/suppliers/api/suppliers.api';
const PartySearchSelect = ({
  value,
  onChange,
  disabled,
  error,
  type = 'customer',
  placeholder,
  searchHint,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const isCustomer = type === 'customer';
  const [searchText, setSearchText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const portalRef = useRef(null);
  const inputRef = useRef(null);
  const [dropdownStyle, setDropdownStyle] = useState(null);
  const debouncedSearch = useDebounce(searchText, 700);
  const searchFn = isCustomer
    ? (params) => getCustomers(params).then((r) => r.items)
    : (params) => getSuppliers(params).then((r) => r.items);
  const getByIdFn = isCustomer ? getCustomerById : getSupplier;
  const queryKey = isCustomer ? 'customers' : 'suppliers';
  const idKey = isCustomer ? 'customerID' : 'supplierID';
  const nameKey = isCustomer ? 'clientName' : 'clientName';
  const { data: searchResults = [], isLoading: isSearching } = useQuery({
    queryKey: [queryKey, 'search', debouncedSearch],
    queryFn: () =>
      searchFn({
        search: debouncedSearch,
        pageSize: 20,
      }),
    enabled: debouncedSearch.length > 0,
  });
  const selectedInResults = useMemo(
    () => searchResults.find((r) => String(r[idKey] ?? r.id) === String(value)),
    [searchResults, value, idKey]
  );
  const { data: selectedEntity } = useQuery({
    queryKey: [queryKey, value],
    queryFn: () => getByIdFn(value),
    enabled: !!value && !selectedInResults,
  });
  const displayEntity = selectedInResults || selectedEntity;
  const displayLabel = displayEntity
    ? transactionName(
        displayEntity,
        isCustomer ? 'customerName' : 'supplierName'
      ) ||
      displayEntity[nameKey] ||
      displayEntity.name ||
      String(value)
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
  const handleSelect = (entity) => {
    const entityId = String(entity[idKey] ?? entity.id);
    const entityName =
      entity[nameKey] ||
      transactionName(entity, isCustomer ? 'customerName' : 'supplierName') ||
      entity.name ||
      '';
    onChange({
      target: {
        value: entityId,
        name: type === 'customer' ? 'customerID' : 'supplierID',
        entityName,
      },
    });
    setSearchText('');
    setIsOpen(false);
  };
  const handleClear = () => {
    onChange({
      target: {
        value: '',
        name: type === 'customer' ? 'customerID' : 'supplierID',
        entityName: '',
      },
    });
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
          placeholder={
            placeholder ||
            (isCustomer
              ? transactionT('labels.searchForACustomer')
              : transactionT('labels.searchForASupplier'))
          }
          disabled={disabled}
          dir={transactionsDir()}
          className={cn(
            'w-full rounded-lg border py-2 ps-10 outline-none transition-colors',
            displayEntity ? 'pe-8' : 'pe-3',
            error ? 'border-red-500' : 'border-gray-200',
            disabled ? 'cursor-not-allowed bg-gray-100' : 'bg-white'
          )}
        />
        {displayEntity && !disabled ? (
          <button
            type="button"
            onClick={handleClear}
            aria-label={transactionT('common:actions.clearSelection')}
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
              dir={transactionsDir()}
              style={dropdownStyle}
              className="z-9999 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg"
            >
              {debouncedSearch.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">
                  {searchHint ||
                    (isCustomer
                      ? transactionT('labels.typeTheCustomerNameToSearch')
                      : transactionT('labels.typeTheSupplierNameToSearch'))}
                </div>
              ) : isSearching ? (
                <div className="p-3 text-sm text-gray-500">
                  {transactionT('labels.loading')}
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">
                  {transactionT('labels.noResultsFound')}
                </div>
              ) : (
                searchResults.map((entity) => {
                  const entityId = entity[idKey] ?? entity.id;
                  const entityName =
                    entity[nameKey] ||
                    transactionName(entity, 'customerName') ||
                    transactionName(entity, 'supplierName') ||
                    entity.name ||
                    '';
                  return (
                    <div
                      key={entityId}
                      onMouseDown={() => handleSelect(entity)}
                      className={cn(
                        'cursor-pointer border-b border-gray-100 p-3 last:border-b-0 hover:bg-gray-50',
                        String(entityId) === String(value) && 'bg-primary/10'
                      )}
                    >
                      <div className="text-sm font-medium">{entityName}</div>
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
