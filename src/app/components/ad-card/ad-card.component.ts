import { Component, Input } from '@angular/core';
import { Ad } from '../../models/ad.model';
import { SharedModule } from '../../shared.module';

@Component({
  selector: 'app-ad-card',
  standalone: true,
  imports: [ SharedModule],
  templateUrl: './ad-card.component.html',
  styleUrl: './ad-card.component.scss'
})
export class AdCardComponent {
  @Input() ad!: Ad;
}
