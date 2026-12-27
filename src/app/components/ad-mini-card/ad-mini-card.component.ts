import { Component, Input } from '@angular/core';
import { Ad } from '../../models/ad.model';
import { SharedModule } from '../../shared.module';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-ad-mini-card',
  standalone: true,
  imports: [ SharedModule, RouterModule],
  templateUrl: './ad-mini-card.component.html',
  styleUrl: './ad-mini-card.component.scss'
})
export class AdMiniCardComponent {
  @Input() ad!: Ad;

  routeToAd(adId : number) {
    
  }
}
