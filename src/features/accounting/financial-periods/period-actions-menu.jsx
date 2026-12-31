import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MoreVertical } from 'lucide-react';
import Dropdown from '../../../shared/ui/dropdown';
import { financialPeriodId, periodState } from './financial-periods.utils';

const PeriodActionsMenu = ({ period, canEdit, isPending, onConfirm }) => {
  const { t, i18n } = useTranslation('accounting');
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef(null);
  const closed = period.isClosed === true || periodState(period) === 'closed';
  const itemClass =
    'block w-full rounded-lg px-3 py-2 text-start text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40';
  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        aria-label={t('labels.actions')}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
      >
        <MoreVertical size={18} />
      </button>
      <Dropdown
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        anchorRef={anchorRef}
      >
        <div dir={i18n.dir()}>
          <a
            href={`/financial-periods/${financialPeriodId(period)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setIsOpen(false)}
            className={itemClass}
          >
            {t('labels.view')}
          </a>
          <button
            type="button"
            disabled={!canEdit || isPending}
            onClick={() => {
              window.open(
                `/financial-periods/${financialPeriodId(period)}/edit`,
                '_blank',
                'noopener,noreferrer'
              );
              setIsOpen(false);
            }}
            className={itemClass}
          >
            {t('labels.edit')}
          </button>
          <button
            type="button"
            disabled={
              !canEdit || isPending || periodState(period) === 'inactive'
            }
            onClick={() => {
              onConfirm({ period, action: closed ? 'reopen' : 'close' });
              setIsOpen(false);
            }}
            className={itemClass}
          >
            {closed ? t('labels.reopen2') : t('labels.close')}
          </button>
        </div>
      </Dropdown>
    </>
  );
};

export default PeriodActionsMenu;
