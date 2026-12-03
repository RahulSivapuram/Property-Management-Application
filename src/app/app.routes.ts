import { Routes } from '@angular/router';
import { OwnersComponent } from './pages/owners/owners.component';
import { BuildingsPageComponent } from './pages/buildings/buildings-page/buildings-page.component';
import { BuildingDetailPageComponent } from './pages/buildings/building-detail/building-detail-page.component';
import { ReceiptPageComponent } from './pages/receipt/receipt-page.component';
import { LoginPageComponent } from './pages/login/login-page.component';
import { authGuard, guestGuard } from './guards/auth.guard';
import { UsersPageComponent } from './pages/users/users-page.component';
import { UnitsPageComponent } from './pages/units/units-page.component';
import { TenantsPageComponent } from './pages/tenants/tenants-page.component';
import { RentCollectionPageComponent } from './pages/rent-collection/rent-collection-page.component';
import { ExpensesPageComponent } from './pages/expenses/expenses-page.component';
import { ReportsComponent } from './pages/reports/reports.component';
import { DashboardPageComponent } from './pages/dashboard/dashboard-page.component';
import { UtilitiesPageComponent } from './pages/utilities/utilities-page.component';
import { ProfitabilityPageComponent } from './pages/profitability/profitability-page.component';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPageComponent,
    canActivate: [guestGuard],
  },
  {
    path: '',
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardPageComponent },
      { path: 'owners', component: OwnersComponent },
      { path: 'buildings', component: BuildingsPageComponent },
      { path: 'buildings/:id', component: BuildingDetailPageComponent },
      { path: 'units', component: UnitsPageComponent },
      { path: 'tenants', component: TenantsPageComponent },
      { path: 'rent-collection', component: RentCollectionPageComponent },
      { path: 'r/:id', component: ReceiptPageComponent },
      { path: 'expenses', component: ExpensesPageComponent },
      { path: 'reports', component: ReportsComponent },
      { path: 'electricity-water', component: UtilitiesPageComponent },
      { path: 'users-roles', component: UsersPageComponent },
      { path: 'profitability', component: ProfitabilityPageComponent },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
