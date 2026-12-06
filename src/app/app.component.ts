import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconComponent } from './icon/icon.component';
import { BuildingsService } from './services/buildings.service';
import { WorkspaceService } from './services/workspace.service';
import { Building } from './models/building';
import { AuthService } from './services/auth.service';

interface NavItem {
  label: string;
  path: string;
  icon: string;
}
interface NavGroup {
  title: string;
  items: NavItem[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLinkActive, RouterLink, IconComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  title = 'sunrisepm';
  sidebarOpen = signal(true);

  authService = inject(AuthService);
  building_service = inject(BuildingsService);
  workspace = inject(WorkspaceService);

  buildings: any = [];
  isDropdownOpen = signal(false);
  selectedOption = signal('');

  constructor() {
    effect(() => {
      if (this.authService.isLoggedIn()) {
        untracked(() => this.pageLoad());
      }
    });

    effect(() => {
      if (!this.authService.isLoggedIn()) this.buildings = [];
    });
  }

  ngOnInit() {
    this.authService.ready();
  }

  visibleNav = computed(() =>
    this.nav
      .map((g) => ({
        ...g,
        items: g.items.filter((i) =>
          this.authService.can(i.path.replace(/^\//, '')),
        ),
      }))
      .filter((g) => g.items.length),
  );

  async pageLoad() {
    await this.building_service.getBuildings();
    this.buildings = this.building_service.buildings();
    this.selectedOption.set(`All buildings (${this.buildings.length})`);
    console.log('App_ts: ', this.buildings);
  }

  selectBuilding(b: { id: number; name: string } | null) {
    this.workspace.buildingFilter.set(b?.id ?? 0);
    this.selectedOption.set(b?.name ?? 'All buildings');
    this.isDropdownOpen.set(false);
  }

  showUserMenu = signal(false);

  toggleUserMenu() {
    this.showUserMenu.update((value) => !value);
  }

  toggleDropdown() {
    this.isDropdownOpen.update((v) => !v);
  }

  nav: NavGroup[] = [
    {
      title: 'Sunrise Properties',
      items: [{ label: 'Owners', path: '/owners', icon: 'layers' }],
    },
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: 'grid_view' },
        { label: 'Profitability', path: '/profitability', icon: 'show_chart' },
      ],
    },
    {
      title: 'Property',
      items: [
        { label: 'Buildings', path: '/buildings', icon: 'apartment' },
        { label: 'Units', path: '/units', icon: 'door_front' },
        { label: 'Tenants', path: '/tenants', icon: 'group' },
      ],
    },
    {
      title: 'Money',
      items: [
        {
          label: 'Rent collection',
          path: '/rent-collection',
          icon: 'currency_rupee',
        },
        { label: 'Expenses', path: '/expenses', icon: 'receipt_long' },
        {
          label: 'Electricity and water',
          path: '/electricity-water',
          icon: 'bolt',
        },
        { label: 'Reports', path: '/reports', icon: 'description' },
        { label: 'Monthly closing', path: '/monthly-closing', icon: 'lock' },
      ],
    },
    // {
    //   title: 'Security',
    //   items: [{ label: 'Visitor gate', path: '/visitor-gate', icon: 'shield' }],
    // },
    {
      title: 'Admin',
      items: [
        {
          label: 'Users and roles',
          path: '/users-roles',
          icon: 'manage_accounts',
        },
        {
          label: 'Owner Settinigs',
          path: '/owner-settings',
          icon: 'settings',
        },
      ],
    },
  ];
}
