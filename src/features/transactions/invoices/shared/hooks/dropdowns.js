// Combined dropdown-data hook for the invoice form.

import { useInvoiceTypes, useProductsServices } from './invoices.queries';
const useDropdowns = () => {
  const { data: invoiceTypes } = useInvoiceTypes();
  const { data: productsServices } = useProductsServices();
  return {
    productsServices,
    invoiceTypes,
  };
};

export default useDropdowns;
