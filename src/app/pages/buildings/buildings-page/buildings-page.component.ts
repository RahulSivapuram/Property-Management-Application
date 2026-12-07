import { Component, computed, inject, signal } from '@angular/core';
import { BuildingsService } from '../../../services/buildings.service';
import { Building } from '../../../models/building';
import { BuildingCardComponent } from '../building-card/building-card.component';
import { IconComponent } from '../../../icon/icon.component';
import { RouterLink } from '@angular/router';
import { AddBuildingDialogComponent } from '../add-building-dialog.component';
import { NotificationService } from '../../../services/notification.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-buildings-page',
  standalone: true,
  imports: [
    BuildingCardComponent,
    IconComponent,
    RouterLink,
    AddBuildingDialogComponent,
  ],
  templateUrl: './buildings-page.component.html',
  styleUrl: './buildings-page.component.css',
})
export class BuildingsPageComponent {
  building_service = inject(BuildingsService);
  notification_service = inject(NotificationService);

  buildings = this.building_service.buildings;

  summary = computed(() => {
    const list = this.buildings();

    return {
      totalBuildings: list.length,
      totalUnits: list.reduce((sum, b) => sum + (b.totalUnits || 0), 0),
      occupiedUnits: list.reduce((sum, b) => sum + (b.occupiedUnits || 0), 0),
    };
  });

  showAdd = signal(false);
  added = signal<Building | null>(null);
  creating = signal(false);

  ngOnInit() {
    this.building_service.getBuildings();
  }

  async onCreate(input: any) {
    if (this.creating()) return;

    this.creating.set(true);
    this.building_service
      .addBuilding(input)
      .pipe(finalize(() => this.creating.set(false)))
      .subscribe({
        next: (response) => {
          console.log('Building Creation:', response);

          this.notification_service.success('Building Is Successfully Created');

          this.showAdd.set(false);
          this.building_service.getBuildings();
        },

        error: (error) => {
          console.error(error);

          this.notification_service.error('Building Creation Failed');
        },
      });
  }
}
