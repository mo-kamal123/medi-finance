import { useTranslation as useTransactionTranslation } from 'react-i18next';
import PageHeading from '../../../../shared/ui/page-heading';
// Supplier invoices list page.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileClock, Plus } from 'lucide-react';
import InvoiceFilters from '../shared/components/invoice-filter';
import Pagination from '../../../../shared/ui/pagination';
import Table from '../../../../shared/ui/table';
import {
  useCustomers,
  useInvoices,
  useInvoiceTypes,
  useSuppliers,
} from '../shared/hooks/invoices.queries';
import { buildStandardPageColumns } from '../shared/utils/invoice-columns';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
const pageType = 'supplier';
const SupplierInvoicesPage = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    pageNumber: 1,
    pageSize: 10,
  });
  const { data, isLoading } = useInvoices(filters, pageType);
  const { data: invoiceTypes } = useInvoiceTypes();
  const { data: customers } = useCustomers();
  const { data: suppliers } = useSuppliers();
  const { items = [], totalPages = 1 } = data || {};
  const columns = buildStandardPageColumns({
    partyNameKey: 'supplierNameAr',
    partyLabel: transactionT('labels.customerCompany'),
    navigate,
  });
  const onAddInvoice = () => {
    navigate(`/suppliers-invoices/new`);
  };
  return (
    <div className="min-w-0 space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: transactionT('labels.supplierInvoices522'),
          },
        ]}
      />
      <div className="flex justify-between items-center bg-white rounded-xl p-6 border border-gray-200">
        <div>
          <PageHeading icon={<FileClock size={20} />}>
            <h1 className="text-2xl font-bold">
              {transactionT('labels.supplierInvoices')}
            </h1>
            <p className="text-sm text-gray-600">
              {transactionT('labels.manageSupplierInvoicesInOnePlace')}
            </p>
          </PageHeading>
        </div>

        <button
          onClick={onAddInvoice}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg"
        >
          <Plus size={16} />
          {transactionT('labels.addInvoice')}
        </button>
      </div>

      <InvoiceFilters
        filters={filters}
        setFilters={setFilters}
        invoiceTypes={invoiceTypes}
        customers={customers}
        suppliers={suppliers}
      />

      <div className="min-w-0 [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap">
        <Table
          columns={columns}
          data={items}
          loading={isLoading}
          onRowClick={(row) => navigate(`/invoices/${row.invoiceID}`)}
        />
      </div>

      <Pagination
        currentPage={filters.pageNumber}
        totalPages={totalPages}
        pageSize={filters.pageSize}
        onPageChange={(page) =>
          setFilters((prev) => ({
            ...prev,
            pageNumber: page,
          }))
        }
        onPageSizeChange={(value) =>
          setFilters((prev) => ({
            ...prev,
            pageSize: value,
            pageNumber: 1,
          }))
        }
      />
    </div>
  );
};
export default SupplierInvoicesPage;
