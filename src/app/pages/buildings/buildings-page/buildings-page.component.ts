import { Component, inject, signal } from '@angular/core';
import { BuildingsService } from '../../../services/buildings.service';
import { Building } from '../../../models/building';
import { BuildingCardComponent } from '../building-card/building-card.component';
import { IconComponent } from '../../../icon/icon.component';
import { RouterLink } from '@angular/router';
import { AddBuildingDialogComponent } from '../add-building-dialog.component';
import { NotificationService } from '../../../services/notification.service';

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
  buildings = this.building_service.buildings;
  notification_service = inject(NotificationService);

  showAdd = signal(false);
  added = signal<Building | null>(null);

  ngOnInit() {
    this.building_service.getBuildings();
  }

  async onCreate(input: any) {
    this.building_service.addBuilding(input).subscribe({
      next: (response) => {
        console.log('Building Creation :', response);
        this.notification_service.success('Building Is Successfully Created');
        this.building_service.getBuildings();
      },
      error: (error) => {
        console.log(error);

        this.notification_service.error('Building Creation Failed');
      },
    });

    this.showAdd.set(false);
  }
}
