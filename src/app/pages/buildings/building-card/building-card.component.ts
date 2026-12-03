import { Component, computed, inject, input } from '@angular/core';
import {
  BuildingsService,
  THEME_COLORS,
} from '../../../services/buildings.service';
import { Building } from '../../../models/building';

@Component({
  selector: 'app-building-card',
  standalone: true,
  imports: [],
  templateUrl: './building-card.component.html',
  styleUrl: './building-card.component.css',
})
export class BuildingCardComponent {
  building_service = inject(BuildingsService);

  building = input<Building>(this.building_service.buildings()[0]);
  themeClasses = computed(
    () => THEME_COLORS[this.building().theme] || THEME_COLORS['blue'],
  );
}
