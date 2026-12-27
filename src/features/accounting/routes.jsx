import { financialPeriodsRoutes } from './financial-periods/routes';
import { openingBalanceRoutes } from './opening-balances/routes';
import { accountsTreeRoutes } from './tree/accouts-tree/routes/routes';
import costCenterRoutes from './tree/cost-tree/routes/routes';
import { linkAccountCostRoutes } from './tree/link-account-cost/routes/routes';
import { financialClosingsRoutes } from './financial-closings/routes';
import { companyAccountSettingsRoutes } from './company-account-settings/routes';

export const accountingRoutes = [
  ...companyAccountSettingsRoutes,
  ...financialPeriodsRoutes,
  ...openingBalanceRoutes,
  ...accountsTreeRoutes,
  ...costCenterRoutes,
  ...linkAccountCostRoutes,
  ...financialClosingsRoutes,
];
