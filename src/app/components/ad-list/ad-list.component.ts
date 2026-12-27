import { Component, OnInit, Input } from '@angular/core';
import { AdService } from '../../services/ad.service';
import { Ad } from '../../models/ad.model';
import { SharedModule } from '../../shared.module';
import { AdMiniCardComponent } from '../ad-mini-card/ad-mini-card.component';

@Component({
  selector: 'app-ad-list',
  standalone: true, 
  imports: [ SharedModule, AdMiniCardComponent
  ],
  templateUrl: './ad-list.component.html',
  styleUrl: './ad-list.component.scss'
})
export class AdListComponent implements OnInit {
  @Input() ads: Ad[] = []; 

  constructor() { }

  ngOnInit(): void {
    /*this.adService.getAds().subscribe(data => {
      this.ads = data;
    });*/
  }  
} 