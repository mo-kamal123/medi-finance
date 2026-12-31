import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { FilePlus2, BookPlus } from 'lucide-react';
import { canViewRoute } from '../../features/auth/route-permissions';
import CustomerInvoicePolicyModal from '../../features/master-data/customers/components/customer-invoice-policy-modal';

const PartyCreateShortcuts = ({
  partyType,
  partyId,
  partyName,
  accountCode,
}) => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const permissions = useOutletContext();
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const invoicePath =
    partyType === 'customer' ? '/customers-invoices' : '/suppliers-invoices';
  const hasPartyId =
    Number.isSafeInteger(Number(partyId)) && Number(partyId) > 0;
  const initialParty = {
    type: partyType,
    id: String(partyId),
    name: partyName,
    accountCode,
  };
  const className =
    'inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white/20 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/30 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <>
      {canViewRoute(permissions, '/entries') && (
        <button
          type="button"
          disabled={!hasPartyId}
          onClick={() => navigate('/entries/new', { state: { initialParty } })}
          className={className}
        >
          <BookPlus size={16} />
          {t('actions.createEntry')}
        </button>
      )}
      {canViewRoute(permissions, invoicePath) && (
        <button
          type="button"
          disabled={!hasPartyId}
          onClick={() => {
            if (partyType === 'customer') {
              setIsPolicyModalOpen(true);
              return;
            }
            navigate(`${invoicePath}/new`, { state: { initialParty } });
          }}
          className={className}
        >
          <FilePlus2 size={16} />
          {t('actions.createInvoice')}
        </button>
      )}
      {isPolicyModalOpen && partyType === 'customer' && (
        <CustomerInvoicePolicyModal
          key={partyId}
          customerId={partyId}
          onClose={() => setIsPolicyModalOpen(false)}
          onSelect={(account) =>
            navigate(`${invoicePath}/new`, {
              state: {
                initialParty: {
                  ...initialParty,
                  customerPolicyID: account.customerPolicyID,
                  accountCode: account.accountCode,
                  name: account.name || partyName,
                },
              },
            })
          }
        />
      )}
    </>
  );
};

export default PartyCreateShortcuts;
