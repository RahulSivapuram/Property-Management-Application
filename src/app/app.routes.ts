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
import { OwnerSettingsPageComponent } from './pages/settings/owner-settings-page.component';
import { MonthlyClosingPageComponent } from './pages/montlyClosing/monthly-closing-page.component';
import { TenantDetailPageComponent } from './pages/tenant-detail-page/tenant-detail-page.component';
import { pageGuard } from './guards/page.guard';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPageComponent,
    canActivate: [guestGuard],
  },
  // {
  //   path: '',
  //   canActivateChild: [authGuard],
  //   children: [
  //     { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  //     { path: 'dashboard', component: DashboardPageComponent },
  //     { path: 'owners', component: OwnersComponent },
  //     { path: 'buildings', component: BuildingsPageComponent },
  //     { path: 'buildings/:id', component: BuildingDetailPageComponent },
  //     { path: 'units', component: UnitsPageComponent },
  //     { path: 'tenants', component: TenantsPageComponent },
  //     { path: 'rent-collection', component: RentCollectionPageComponent },
  //     { path: 'r/:id', component: ReceiptPageComponent },
  //     { path: 'expenses', component: ExpensesPageComponent },
  //     { path: 'reports', component: ReportsComponent },
  //     { path: 'electricity-water', component: UtilitiesPageComponent },
  //     { path: 'users-roles', component: UsersPageComponent },
  //     { path: 'profitability', component: ProfitabilityPageComponent },
  //     { path: 'monthly-closing', component: MonthlyClosingPageComponent },
  //     { path: 'tenants/:id', component: TenantDetailPageComponent },
  //     { path: 'owner-settings', component: OwnerSettingsPageComponent },
  //   ],
  // },
  {
    path: '',
    canActivateChild: [authGuard, pageGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        component: DashboardPageComponent,
        data: { page: 'dashboard' },
      },
      { path: 'owners', component: OwnersComponent, data: { page: 'owners' } },
      {
        path: 'buildings',
        component: BuildingsPageComponent,
        data: { page: 'buildings' },
      },
      {
        path: 'buildings/:id',
        component: BuildingDetailPageComponent,
        data: { page: 'buildings' },
      },
      { path: 'units', component: UnitsPageComponent, data: { page: 'units' } },
      {
        path: 'tenants',
        component: TenantsPageComponent,
        data: { page: 'tenants' },
      },
      {
        path: 'tenants/:id',
        component: TenantDetailPageComponent,
        data: { page: 'tenants' },
      },
      {
        path: 'rent-collection',
        component: RentCollectionPageComponent,
        data: { page: 'rent-collection' },
      },
      {
        path: 'r/:id',
        component: ReceiptPageComponent,
        data: { page: 'rent-collection' },
      },
      {
        path: 'expenses',
        component: ExpensesPageComponent,
        data: { page: 'expenses' },
      },
      {
        path: 'reports',
        component: ReportsComponent,
        data: { page: 'reports' },
      },
      {
        path: 'electricity-water',
        component: UtilitiesPageComponent,
        data: { page: 'electricity-water' },
      },
      {
        path: 'users-roles',
        component: UsersPageComponent,
        data: { page: 'users-roles' },
      },
      {
        path: 'profitability',
        component: ProfitabilityPageComponent,
        data: { page: 'profitability' },
      },
      {
        path: 'monthly-closing',
        component: MonthlyClosingPageComponent,
        data: { page: 'monthly-closing' },
      },
      {
        path: 'owner-settings',
        component: OwnerSettingsPageComponent,
        data: { page: 'owner-settings' },
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
