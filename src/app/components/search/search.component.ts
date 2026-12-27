import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from '../../shared.module';
import { Ad } from '../../models/ad.model';
import { AdMiniCardComponent } from '../ad-mini-card/ad-mini-card.component';
import { CardSkeletonComponent } from '../card-skeleton/card-skeleton.component';
import { PageEvent } from '@angular/material/paginator';
import { AdService } from '../../services/ad.service';
import { NotificationService } from '../../services/notification.service';
import { SeoService } from '../../services/seo.service';
import { BikeType } from '../../models/bike.model';
import { BIKE_TYPE_OPTIONS, BIKE_CONDITION_OPTIONS, BIKE_FRAME_MATERIAL_OPTIONS, BIKE_COLOR_OPTIONS } from '@shared';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [ SharedModule, AdMiniCardComponent, CardSkeletonComponent],
  templateUrl: './search.component.html',
  styleUrl: './search.component.scss'
})
export class SearchComponent implements OnInit {

  readonly brakeSuggestions = [
    'Shimano', 'SRAM', 'Campagnolo'
  ];

  readonly gearSuggestions = [
    'Shimano', 'SRAM', 'Campagnolo'
  ];

  searchCriteria: any;
  searchForm = new FormGroup({
    brand: new FormControl(''),
    model: new FormControl(''),
    type: new FormControl(''),
    minPrice: new FormControl(''),
    maxPrice: new FormControl(''),
    condition: new FormControl(["1", "2", "3", "4", "5"]),  // Preselect all conditions
    frameMaterial: new FormControl(''),
    wheelSize: new FormControl(''),
    gearCount: new FormControl(''),
    gearGroup: new FormControl(''),
    brakeSystem: new FormControl(''),
    brakeGroup: new FormControl(''),
    color: new FormControl(''),
    cassette: new FormControl(''),
    crankset: new FormControl(''),
    hasReceipt: new FormControl<boolean | null>(null),
  });

  sortForm = new FormGroup({
    sortCriteria: new FormControl(
      'priceAsc' // Default sort criteria
    ),
  });

  ads: Ad[] = []; // Full list of ads (fetched after search)
  paginatedAds: Ad[] = []; // Paginated list of ads
  pageSize = 15; // Default page size
  pageIndex = 0; // Default page index
  totalAds = 0; // To track total ads after search
  loading: boolean = false;

  BikeType = BikeType;
  readonly bikeTypeOptions = BIKE_TYPE_OPTIONS;
  readonly bikeConditionOptions = BIKE_CONDITION_OPTIONS;
  readonly bikeFrameMaterialOptions = BIKE_FRAME_MATERIAL_OPTIONS;
  readonly bikeColorOptions = BIKE_COLOR_OPTIONS;

  readonly brandSuggestions = [
    'Trek', 'Specialized', 'Giant', 'Cannondale', 'Scott', 'Bianchi',
    'Cube', 'Cervélo', 'BMC', 'Pinarello', 'Ridley', 'Canyon',
    'Orbea', 'Focus', 'Merida', 'Santa Cruz', 'Felt', 'KTM', 'Look', 'Colnago'
  ];

  readonly brakeSystemOptions = [
    { value: 'Fælgebremser', label: 'Fælgebremser (Rim)' },
    { value: 'Skivebremser', label: 'Skivebremser (Disc)' }
  ];

  getActiveFiltersCount(): number {
    let count = 0;
    if (this.searchForm.value.brand) count++;
    if (this.searchForm.value.model) count++;
    if (this.searchForm.value.type !== null && this.searchForm.value.type !== '') count++;
    if (this.searchForm.value.minPrice) count++;
    if (this.searchForm.value.maxPrice) count++;
    const conditions = this.searchForm.value.condition || [];
    if (conditions.length > 0 && conditions.length < 5) count++;
    if (this.searchForm.value.frameMaterial) count++;
    if (this.searchForm.value.wheelSize) count++;
    if (this.searchForm.value.gearCount) count++;
    if (this.searchForm.value.gearGroup) count++;
    if (this.searchForm.value.brakeSystem) count++;
    if (this.searchForm.value.brakeGroup) count++;
    if (this.searchForm.value.color) count++;
    if (this.searchForm.value.cassette) count++;
    if (this.searchForm.value.crankset) count++;
    if (this.searchForm.value.hasReceipt === true) count++;
    return count;
  }

  clearFilters(): void {
    this.searchForm.reset({
      condition: ["1", "2", "3", "4", "5"]
    });
    this.onSearch();
  }

  constructor(
    private route: ActivatedRoute, 
    private router: Router,
    private adService: AdService,
    private notificationService: NotificationService,
    private seoService: SeoService
  ) {}

  ngOnInit() {
    this.seoService.setPageMeta('Søg cykler', 'Find din næste cykel blandt hundredvis af annoncer. Brug vores filtre til at finde præcis den cykel, du leder efter.');
    
    // Subscribe to query parameters and initialize search criteria
    this.route.queryParams.subscribe(params => {
      this.searchCriteria = params;
      this.searchForm.patchValue(this.searchCriteria);

      this.fetchAds(); // Fetch ads based on search criteria
    });
  }

  // Handle form submission for search
  onSearch() {
    const searchCriteria = this.searchForm.value;
    // Update the URL with query parameters for the search
    this.router.navigate(['/search'], { queryParams: searchCriteria });
  }

  // Fetch ads based on the search criteria
  fetchAds() {
    this.loading = true;
    
    // Parse conditions array to integers
    const conditions = this.searchCriteria.condition 
      ? (Array.isArray(this.searchCriteria.condition) 
          ? this.searchCriteria.condition.map((c: string) => parseInt(c, 10))
          : [parseInt(this.searchCriteria.condition, 10)])
      : undefined;
    
    // Only send conditions if it's not all 5 values (default state)
    const shouldSendConditions = conditions && conditions.length > 0 && conditions.length < 5;
    
    // Parse type - only send if it's explicitly set and not empty string
    const typeValue = this.searchCriteria.type;
    let parsedType = undefined;
    if (typeValue !== null && typeValue !== undefined && typeValue !== '') {
      const typeNum = parseInt(typeValue, 10);
      if (!isNaN(typeNum)) {
        parsedType = typeNum;
      }
    }
    
    const searchParams: any = {
      pageNumber: this.pageIndex + 1, // API uses 1-based indexing
      pageSize: this.pageSize
    };
    
    // Only add parameters if they have actual values
    if (this.searchCriteria.brand && this.searchCriteria.brand.trim() !== '') {
      searchParams.brand = this.searchCriteria.brand.trim();
    }
    if (this.searchCriteria.model && this.searchCriteria.model.trim() !== '') {
      searchParams.model = this.searchCriteria.model.trim();
    }
    if (this.searchCriteria.frameMaterial && this.searchCriteria.frameMaterial.trim() !== '') {
      searchParams.frameMaterial = this.searchCriteria.frameMaterial.trim();
    }
    if (this.searchCriteria.wheelSize && this.searchCriteria.wheelSize.trim() !== '') {
      searchParams.wheelSize = this.searchCriteria.wheelSize.trim();
    }
    if (this.searchCriteria.gearCount && this.searchCriteria.gearCount.trim() !== '') {
      const gC = parseInt(this.searchCriteria.gearCount, 10);
      if (!isNaN(gC)) {
        searchParams.gearCount = gC;
      }
    }
    if (this.searchCriteria.brakeSystem && this.searchCriteria.brakeSystem.trim() !== '') {
      searchParams.brakeSystem = this.searchCriteria.brakeSystem.trim();
    }
    if (this.searchCriteria.gearGroup && this.searchCriteria.gearGroup.trim() !== '') {
      searchParams.gearGroup = this.searchCriteria.gearGroup.trim();
    }
    if (this.searchCriteria.brakeGroup && this.searchCriteria.brakeGroup.trim() !== '') {
      searchParams.brakeGroup = this.searchCriteria.brakeGroup.trim();
    }
    if (this.searchCriteria.color && this.searchCriteria.color.trim() !== '') {
      searchParams.color = this.searchCriteria.color.trim();
    }
    if (this.searchCriteria.cassette && this.searchCriteria.cassette.trim() !== '') {
      searchParams.cassette = this.searchCriteria.cassette.trim();
    }
    if (this.searchCriteria.crankset && this.searchCriteria.crankset.trim() !== '') {
      searchParams.crankset = this.searchCriteria.crankset.trim();
    }
    if (this.searchCriteria.hasReceipt === 'true' || this.searchCriteria.hasReceipt === true) {
      searchParams.hasReceipt = true;
    }
    if (parsedType !== undefined) {
      searchParams.type = parsedType;
    }
    if (this.searchCriteria.city && this.searchCriteria.city.trim() !== '') {
      searchParams.city = this.searchCriteria.city.trim();
    }
    if (this.searchCriteria.minPrice && this.searchCriteria.minPrice.trim() !== '') {
      const minPrice = parseInt(this.searchCriteria.minPrice, 10);
      if (!isNaN(minPrice)) {
        searchParams.minPrice = minPrice;
      }
    }
    if (this.searchCriteria.maxPrice && this.searchCriteria.maxPrice.trim() !== '') {
      const maxPrice = parseInt(this.searchCriteria.maxPrice, 10);
      if (!isNaN(maxPrice)) {
        searchParams.maxPrice = maxPrice;
      }
    }
    if (shouldSendConditions) {
      searchParams.conditions = conditions;
    }

    this.adService.getAds(searchParams).subscribe({
      next: (response) => {
        if (response.success) {
          this.paginatedAds = response.data.data;
          this.totalAds = response.data.totalRecords;
          this.loading = false;
        }
      },
      error: (error) => {
        this.notificationService.error('Kunne ikke hente søgeresultater. Prøv igen.');
        this.loading = false;
      }
    });
  }

  // Handle paginator page change
  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.pageIndex = event.pageIndex;
    this.fetchAds(); // Refetch with new page
  }

  onSortChange() {
    const sortCriteria = this.sortForm.value.sortCriteria;
    // Sort the current paginated results client-side
    if (sortCriteria === 'priceAsc') {
      this.paginatedAds.sort((a, b) => a.price - b.price);
    } else if (sortCriteria === 'priceDesc') {
      this.paginatedAds.sort((a, b) => b.price - a.price);
    } else if (sortCriteria === 'yearAsc') {
      this.paginatedAds.sort((a, b) => a.bike.year - b.bike.year);
    } else if (sortCriteria === 'yearDesc') {
      this.paginatedAds.sort((a, b) => b.bike.year - a.bike.year);
    }
  }
}


