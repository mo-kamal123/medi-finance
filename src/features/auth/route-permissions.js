import { isSuperAdmin } from './authorization.js';
import {
  generalAccountReports,
  reportRouteAliases,
} from '../reports/general-accounts/report-catalog.js';
import { supplierReports } from '../reports/suppliers/report-catalog.js';
import { additionalBankReports } from '../reports/banking/report-catalog.js';

// Compatibility for permission catalogs without dedicated resources.
// An explicit dedicated permission, including a denial, always takes priority.
const resourceFallbacks = new Map([['FinancialClosings', 'TrialBalance']]);

const routeResources = new Map([
  ['accounts-tree', 'ChartOfAccounts'],
  ['cost-tree', 'CostCenters'],
  ['financial-closings', 'FinancialClosings'],
  ['financial-periods', 'FinancialPeriods'],
  ['opening-balance-batches', 'OpeningBalances'],
  ['link', 'AccountCostCenterLink'],
  ['invoices', 'Invoices'],
  ['customers-invoices', 'Invoices'],
  ['suppliers-invoices', 'Invoices'],
  ['general-invoices', 'Invoices'],
  ['batches-invoices', 'Invoices'],
  ['entries', 'Journal'],
  ['cash-transactions', 'CashTransactions'],
  ['cash-vouchers', 'CashVouchers'],
  ['commercial-papers', 'CommercialPapers'],
  ['banks', 'Banks'],
  ['cheques', 'Cheques'],
  ['reconciliations', 'BankReconciliations'],
  ['customers', 'Customers'],
  ['consumption-report', 'AlwatanyaReport'],
  ['suppliers', 'Suppliers'],
  ['batches', 'Batches'],
  ['users', 'Users'],
  ['roles', 'Roles'],
  ['bank-statement', 'BankStatement'],
  ['bank-transactions', 'BankTransactionsReport'],
  ['bank-balances', 'BankBalances'],
  ['bank-reconciliation', 'BankReconciliation'],
  ['bank-transfers', 'BankTransfersReport'],
  ['cheques-report', 'BankCheques'],
  ['outstanding-cheques', 'BankOutstandingCheques'],
  ['cash-flow', 'BankCashFlow'],
  ['balance-sheet', 'BalanceSheet'],
  ['income-statement', 'IncomeStatement'],
  ['trial-balance', 'TrialBalance'],
  ['general-ledger', 'GeneralLedger'],
  ['aging-report', 'ARAging'],
  ['mediconsult-payables', 'MediconsultPayables'],
  ...generalAccountReports.map((report) => [report.id, report.resource]),
  ...supplierReports.map((report) => [report.id, report.resource]),
  ...additionalBankReports.map((report) => [report.id, report.resource]),
  ...reportRouteAliases.map((alias) => [
    alias.id,
    generalAccountReports.find((report) => report.id === alias.reportId)
      .resource,
  ]),
]);

export const canViewRoute = (permissions, pathname, profile) => {
  if (pathname === '/') return true;
  const section = pathname.replace(/^\/+/, '').split('/')[0].toLowerCase();
  if (section === 'companies') return isSuperAdmin(profile);
  if (section === 'company-account-settings')
    return isSuperAdmin(profile) || permissions?.Accounts?.View === true;
  const resource = routeResources.get(section);
  const resources = Array.isArray(resource) ? resource : [resource];
  return resources.some((item) => {
    if (!item) return false;
    if (Object.hasOwn(permissions ?? {}, item)) {
      return permissions[item]?.View === true;
    }
    const fallback = resourceFallbacks.get(item);
    return Boolean(fallback && permissions?.[fallback]?.View === true);
  });
};

export const filterNavigation = (items, permissions, profile) =>
  items.flatMap((item) => {
    if (!item.sub) {
      const allowed = canViewRoute(permissions, item.link, profile);
      // Sidebar discoverability does not grant access to the protected route.
      if (item.alwaysShowInSidebar)
        return [{ ...item, permissionRequired: !allowed }];
      return allowed ? [item] : [];
    }

    const sub = filterNavigation(item.sub, permissions, profile);
    return sub.length ? [{ ...item, sub }] : [];
  });
