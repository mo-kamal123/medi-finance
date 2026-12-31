import { useTranslation as useTransactionTranslation } from 'react-i18next';
import DeleteJournalEntryButton from '../components/delete-journal-entry-button';
import { useParams } from 'react-router-dom';
import PageLoader from '../../../../shared/ui/page-loader';
import NotFound from '../../../../shared/ui/not-found';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import JournalEntryForm from '../components/journal-entry-form';
import { useJournalEntry } from '../hooks/entries.queries';
const ViewJournalEntryPage = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const { id } = useParams();
  const { data, isLoading, isError } = useJournalEntry(id);
  if (isLoading) {
    return <PageLoader label={transactionT('labels.loadingTheJournalEntry')} />;
  }
  if (isError || !data) {
    return (
      <NotFound
        label={transactionT('labels.unableToLoadJournalEntryDetails')}
      />
    );
  }
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: transactionT('labels.journalEntries'),
            to: '/entries',
          },
          {
            label:
              data.journalEntryNumber ||
              transactionT('labels.entry', {
                value1: id,
              }),
          },
        ]}
      />
      <JournalEntryForm
        defaultValues={data}
        mode="edit"
        headerActions={<DeleteJournalEntryButton entry={data} entryId={id} />}
      />
    </div>
  );
};
export default ViewJournalEntryPage;
