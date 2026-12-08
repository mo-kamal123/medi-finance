import { useNavigate, useOutletContext } from 'react-router-dom';
import { FilePlus2, BookPlus } from 'lucide-react';
import { canViewRoute } from '../../features/auth/route-permissions';

const PartyCreateShortcuts = ({ partyType, partyId, partyName, accountCode }) => {
  const navigate = useNavigate();
  const permissions = useOutletContext();
  const invoicePath = partyType === 'customer' ? '/customers-invoices' : '/suppliers-invoices';
  const hasPartyId = Number.isSafeInteger(Number(partyId)) && Number(partyId) > 0;
  const initialParty = { type: partyType, id: String(partyId), name: partyName, accountCode };
  const className = 'inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-white/20 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/30 disabled:cursor-not-allowed disabled:opacity-50';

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
          إنشاء قيد
        </button>
      )}
      {canViewRoute(permissions, invoicePath) && (
        <button
          type="button"
          disabled={!hasPartyId}
          onClick={() => navigate(`${invoicePath}/new`, { state: { initialParty } })}
          className={className}
        >
          <FilePlus2 size={16} />
          إنشاء فاتورة
        </button>
      )}
    </>
  );
};

export default PartyCreateShortcuts;
