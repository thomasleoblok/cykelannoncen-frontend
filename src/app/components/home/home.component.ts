import { Component, OnInit } from '@angular/core';
import { Ad, AdClass, AdType } from '../../models/ad.model';
import { AdListComponent } from '../ad-list/ad-list.component';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { AdService } from '../../services/ad.service';
import { NotificationService } from '../../services/notification.service';
import { SeoService } from '../../services/seo.service';
import { SharedModule } from '../../shared.module';
import { AdMiniCardComponent } from '../ad-mini-card/ad-mini-card.component';
import { CardSkeletonComponent } from '../card-skeleton/card-skeleton.component';
import { Router } from '@angular/router';
import { BikeClass } from '../../models/bike.model';
import { BIKE_TYPE_OPTIONS, BIKE_CONDITION_OPTIONS } from '@shared';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [AdMiniCardComponent, CardSkeletonComponent, SharedModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent  implements OnInit {
  ads: Ad[] = [];
  featuredAds: Ad[] = [];
  loading: boolean = true;
  featuredLoading: boolean = true;
  
  readonly bikeTypeOptions = BIKE_TYPE_OPTIONS;
  readonly bikeConditionOptions = BIKE_CONDITION_OPTIONS;

  readonly brandSuggestions = [
    'Trek', 'Specialized', 'Giant', 'Cannondale', 'Scott', 'Bianchi',
    'Cube', 'Cervélo', 'BMC', 'Pinarello', 'Ridley', 'Canyon',
    'Orbea', 'Focus', 'Merida', 'Santa Cruz', 'Felt', 'KTM', 'Look', 'Colnago'
  ];

  readonly brakeSuggestions = [
    'Shimano', 'SRAM', 'Campagnolo'
  ];

  readonly gearSuggestions = [
    'Shimano', 'SRAM', 'Campagnolo'
  ];

  readonly brakeSystemOptions = [
    { value: 'Fælgebremser', label: 'Fælgebremser (Rim)' },
    { value: 'Skivebremser', label: 'Skivebremser (Disc)' }
  ];

  searchForm = new FormGroup({
    brand: new FormControl(''),
    model: new FormControl(''),
    type: new FormControl(''),
    minPrice: new FormControl(''),
    maxPrice: new FormControl(''),
    condition: new FormControl(["1", "2", "3", "4", "5"]),
    frameMaterial: new FormControl(''),
    wheelSize: new FormControl(''),
    gearCount: new FormControl(''),
    gearGroup: new FormControl(''),
    brakeSystem: new FormControl(''),
    brakeGroup: new FormControl(''),
  });
  
  
  constructor(
    private fb: FormBuilder, 
    private adService: AdService, 
    private router: Router,
    private notificationService: NotificationService,
    private seoService: SeoService
  ) {}

  ngOnInit(): void {
    this.seoService.setPageMeta(
      'Danmarks nye markedsplads for brugte cykler', 
      'Find din næste drømmecykel på Cykelannoncen. Vi har et stort udvalg af racercykler, mountainbikes, citybikes og meget mere.'
    );
    this.fetchFeaturedAds();
    this.fetchAllAds();
  }

  onSearch() {
    const searchCriteria = this.searchForm.value;

    // Navigate to SearchComponent with queryParams
    this.router.navigate(['/search'], { queryParams: searchCriteria });
    
  }

  fetchFeaturedAds() {
    this.featuredLoading = true;
    this.adService.getFeaturedAds().subscribe({
      next: (ads: Ad[]) => {
        this.featuredAds = ads.slice(0, 6); // Top 6 featured ads
        this.featuredLoading = false;
      },
      error: (error) => {
        console.error('Error fetching featured ads:', error);
        this.featuredLoading = false;
      }
    });
  }

  fetchAllAds() {
    this.loading = true;
    this.adService.getAds({ pageNumber: 1, pageSize: 12 }).subscribe({
      next: (response) => {
        if (response.success) {
          this.ads = response.data.data;
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error fetching ads:', error);
        this.loading = false;
      }
    });
  }
}

