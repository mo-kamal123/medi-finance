import { useLocation } from 'react-router-dom';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import JournalEntryForm from '../components/journal-entry-form';

const NewJournalEntryPage = () => {
  const { state } = useLocation();
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          { label: 'القيود اليومية', to: '/entries' },
          { label: 'إضافة قيد جديد' },
        ]}
      />
      <JournalEntryForm mode="create" initialParty={state?.initialParty} />
    </div>
  );
};

export default NewJournalEntryPage;
