import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import JournalEntryForm from '../components/journal-entry-form';
const NewJournalEntryPage = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const { state } = useLocation();
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: transactionT('labels.journalEntries'),
            to: '/entries',
          },
          {
            label: transactionT('labels.addNewEntry'),
          },
        ]}
      />
      <JournalEntryForm mode="create" initialParty={state?.initialParty} />
    </div>
  );
};
export default NewJournalEntryPage;
