import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { canViewRoute } from '../../features/auth/route-permissions';

const PartyLedgerButton = ({
  partyType,
  partyId,
  customerPolicyId,
  variant = 'default',
}) => {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const permissions = useOutletContext();

  if (!canViewRoute(permissions, '/general-ledger')) return null;

  const hasPartyId =
    Number.isSafeInteger(Number(partyId)) && Number(partyId) > 0;
  const hasRequiredIds =
    hasPartyId &&
    (partyType !== 'customer' ||
      (Number.isSafeInteger(Number(customerPolicyId)) &&
        Number(customerPolicyId) > 0));

  return (
    <button
      type="button"
      disabled={!hasRequiredIds}
      onClick={(event) => {
        event.stopPropagation();
        if (!hasRequiredIds) return;
        const params = new URLSearchParams({
          [`${partyType}Id`]: String(partyId),
        });
        if (partyType === 'customer') {
          params.set('customerPolicyId', String(customerPolicyId));
        }
        navigate(`/general-ledger?${params}`);
      }}
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        variant === 'header'
          ? 'bg-white/20 text-white hover:bg-white/30'
          : 'border border-primary/30 bg-primary/5 text-primary hover:bg-primary/10'
      }`}
    >
      <BookOpen size={16} />
      {t('actions.viewLedger')}
    </button>
  );
};

export default PartyLedgerButton;
