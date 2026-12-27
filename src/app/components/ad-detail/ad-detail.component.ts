import { SharedModule } from '../../shared.module';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { User } from '../../models/user.model';
import { Ad } from '../../models/ad.model';
import { AdService } from '../../services/ad.service';
import { AuthService } from '../../services/auth.service';
import { FavoriteService } from '../../services/favorite.service';
import { AdMiniCardComponent } from '../ad-mini-card/ad-mini-card.component';
import { BikeType } from '../../models/bike.model';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { NotificationService } from '../../services/notification.service';
import { SeoService } from '../../services/seo.service';
import { AdContactInfo } from '../../services/ad.service';

@Component({
  selector: 'app-ad-detail',
  standalone: true,
  imports: [SharedModule, AdMiniCardComponent, MatProgressSpinnerModule],
  templateUrl: './ad-detail.component.html',
  styleUrl: './ad-detail.component.scss'
})
export class AdDetailComponent implements OnInit {
  ad: Ad | undefined;
  user: User | undefined;
  similarAds: Ad[] = [];
  loading: boolean = true;
  currentUserId: number | null = null;
  isFavorited: boolean = false;
  isCheckingFavorite: boolean = true;
  isContactInfoVisible: boolean = false;
  isLoadingContactInfo: boolean = false;
  currentImageIndex: number = 0;
  allImages: string[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private adService: AdService,
    private authService: AuthService,
    private favoriteService: FavoriteService,
    private notificationService: NotificationService,
    private seoService: SeoService
  ) { }

  ngOnInit(): void {
    // Get current user ID
    this.currentUserId = this.authService.getLoggedInUserId();
    
    // Subscribe to route parameters to handle navigation to the same component
    this.route.paramMap.subscribe(params => {
        const idParam = params.get('id');
        if (idParam) {
            const adId = Number(idParam);
            if (!isNaN(adId) && idParam.trim() !== '') {
                this.loadAd(adId);
            } else {
                this.loadAdBySlug(idParam);
            }
        } else {
            this.router.navigate(['/']);
        }
    });
  }

  loadAd(adId: number): void {
      this.loading = true;
      this.ad = undefined;
      this.currentImageIndex = 0;
      
      this.adService.getAd(adId).subscribe({
        next: (response) => {
          if (response.success) {
            this.handleAdLoad(response.data);
          }
        },
        error: (error) => {
          console.error('Error fetching ad:', error);
          this.loading = false;
          this.router.navigate(['/']);
        }
      });
  }

  loadAdBySlug(slug: string): void {
      this.loading = true;
      this.ad = undefined;
      this.currentImageIndex = 0;
      
      this.adService.getAdBySlug(slug).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.handleAdLoad(response.data);
          } else {
            this.router.navigate(['/']);
          }
        },
        error: (error) => {
          console.error('Error fetching ad by slug:', error);
          this.loading = false;
          this.router.navigate(['/']);
        }
      });
  }

  private handleAdLoad(adFromApi: Ad): void {
      this.ad = JSON.parse(JSON.stringify(adFromApi)) as Ad;
this.user = this.ad!.user;
      
      // Setup images array
      this.allImages = [];
      if (this.ad!.imageUrls && this.ad!.imageUrls.length > 0) {
        this.allImages = [...this.ad!.imageUrls];
      } else if (this.ad!.imageUrl) {
        this.allImages = [this.ad!.imageUrl];
      } else {
        this.allImages = ['https://picsum.photos/800/600'];
      }
      
      this.loading = false;
      
       // Note: methods are available on the class instance, so we can call them.
       const typeName = this.getBikeTypeName(this.ad!.bike.type);
       const conditionText = this.getConditionText(this.ad!.bike.condition);

      // Set SEO tags using new metadata with fallback
      const title = this.ad!.metaTitle || `${this.ad!.bike.brand} ${this.ad!.bike.model}`; 
      const description = this.ad!.metaDescription || `Brugt ${title} (${this.ad!.bike.year}) til salg i ${this.ad!.city}. Pris: ${this.ad!.price} kr. Type: ${typeName}. Stand: ${conditionText}.`;
      
      this.seoService.setAdDetailMeta(title, description, this.allImages[0], this.ad!.price);
      
      // Check if ad is favorited
      this.checkFavoriteStatus(this.ad!.adId);
      
      // Fetch similar ads based on bike brand
      if (this.ad!.bike.brand) {
        this.fetchSimilarAds(this.ad!.bike.brand, this.ad!.adId);
      }
  }

  fetchSimilarAds(brand: string, currentAdId: number): void {
    this.adService.getAds({ brand, pageNumber: 1, pageSize: 6 }).subscribe({
      next: (response) => {
        if (response.success) {
          this.similarAds = response.data.data.filter(ad => ad.adId !== currentAdId).slice(0, 6);
        }
      },
      error: (error) => {
        console.error('Error fetching similar ads:', error);
      }
    });
  }

  nextImage(): void {
    if (this.allImages.length > 1) {
      this.currentImageIndex = (this.currentImageIndex + 1) % this.allImages.length;
    }
  }

  prevImage(): void {
    if (this.allImages.length > 1) {
      this.currentImageIndex = (this.currentImageIndex - 1 + this.allImages.length) % this.allImages.length;
    }
  }

  setCurrentImage(index: number): void {
    this.currentImageIndex = index;
  }

  getBikeTypeName(type: BikeType | null | undefined): string {
    if (!type && type !== 0) return 'Ukendt';
    const typeNames: { [key in BikeType]: string } = {
      [BikeType.Race]: 'Race',
      [BikeType.Gravel]: 'Gravel',
      [BikeType.MTB]: 'MTB',
      [BikeType.El]: 'El-cykel',
      [BikeType.Hybrid]: 'Hybrid',
      [BikeType.City]: 'Bycykel',
      [BikeType.Children]: 'Børnecykel'
    };
    return typeNames[type] || 'Ukendt';
  }

  getConditionText(condition: number | null | undefined): string {
    if (condition === null || condition === undefined) return 'Ukendt';
    const conditionTexts: { [key: number]: string } = {
      1: 'Meget slidt',
      2: 'Velbrugt',
      3: 'God stand',
      4: 'Næsten ubrugt',
      5: 'Fabriksny'
    };
    return conditionTexts[condition] || 'Ukendt';
  }

  isOwnAd(): boolean {
    return this.currentUserId !== null && 
           this.user !== undefined && 
           this.currentUserId === this.user.userId;
  }

  editAd(): void {
    if (this.ad && this.ad!.adId) {
      this.router.navigate(['/edit-ad', this.ad!.adId]);
    }
  }

  checkFavoriteStatus(adId: number): void {
    if (!this.currentUserId) {
      this.isCheckingFavorite = false;
      return;
    }

    this.favoriteService.checkFavorite(adId).subscribe({
      next: (response) => {
        this.isFavorited = response.data;
        this.isCheckingFavorite = false;
      },
      error: () => {
        this.isCheckingFavorite = false;
      }
    });
  }

  saveFavorite(): void {
    // Check if user is logged in
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    if (!this.ad) return;

    const action = this.isFavorited ? 'Fjern fra favoritter?' : 'Gem som favorit?';
    
    this.favoriteService.toggleFavorite(this.ad!.adId, this.isFavorited).subscribe({
      next: (response) => {
        if (response.success) {
          this.isFavorited = !this.isFavorited;
          const message = this.isFavorited 
            ? 'Annoncen er gemt i dine favoritter!' 
            : 'Annoncen er fjernet fra favoritter';
          // Could use a snackbar here instead of alert
          
        }
      },
      error: (error) => {
        console.error('Error toggling favorite:', error);
        this.notificationService.error('Kunne ikke ændre favorit status');
      }
    });
  }

  shareAd(): void {
    if (!this.ad) return;

    const shareUrl = window.location.href;
    const shareTitle = `${this.ad!.bike.brand} ${this.ad!.bike.model} - ${this.ad!.price} kr.`;

    // Check if Web Share API is available
    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: `Tjek denne ${this.getBikeTypeName(this.ad!.bike.type)} cykel på Cykelannoncen`,
        url: shareUrl
      }).catch(() => {
        // Fallback to clipboard
        this.copyToClipboard(shareUrl);
      });
    } else {
      // Fallback to clipboard
      this.copyToClipboard(shareUrl);
    }
  }

  private copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.notificationService.success('Link kopieret til udklipsholder!');
    }).catch(() => {
      console.error('Kunne ikke kopiere link');
      this.notificationService.error('Kunne ikke kopiere link');
    });
  }

  contactSeller(): void {
    // Check if user is logged in
    if (!this.authService.isAuthenticated() || !this.user || !this.ad) {
      // Redirect to login if not authenticated
      this.router.navigate(['/login']);
      return;
    }

    // Get userId from user object
    const userId = this.user.userId;
    
    if (userId && this.ad!.adId) {
      
      this.router.navigate(['/chat', userId, this.ad!.adId], {
        state: { 
          firstName: this.user.firstName,
          lastName: this.user.lastName,
          adId: this.ad!.adId,
          adTitle: `${this.ad!.bike.brand} ${this.ad!.bike.model}`
        }
      });
    }
  }

  reportAdAnonymously(): void {
    if (!this.ad) {
      return;
    }

    const reasonInput = prompt('Rapporter annonce anonymt\n\nSkriv gerne en kort årsag (valgfri):', '');
    if (reasonInput === null) {
      return;
    }

    const reason = reasonInput.trim();

    this.adService.reportAd(this.ad!.adId, {
      reason: reason.length > 0 ? reason : undefined,
      sourcePage: window.location.pathname
    }).subscribe({
      next: () => {
        this.notificationService.success('Tak. Annoncen er rapporteret anonymt og vil blive gennemgået.');
      },
      error: (error) => {
        console.error('Error reporting ad:', error);
        this.notificationService.error(error?.error?.message || 'Kunne ikke rapportere annoncen lige nu. Prøv igen senere.');
      }
    });
  }

  revealContactInfo(): void {
    if (!this.ad) {
      return;
    }

    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    if (this.isContactInfoVisible) {
      return;
    }

    this.isLoadingContactInfo = true;
    this.adService.getAdContactInfo(this.ad!.adId).subscribe({
      next: (response) => {
        if (!response.success || !this.user) {
          this.notificationService.error('Kunne ikke hente kontaktoplysninger');
          this.isLoadingContactInfo = false;
          return;
        }

        const contactInfo = response.data as AdContactInfo;
        this.user.email = contactInfo.email;
        this.user.phoneNumber = contactInfo.phoneNumber || '';
        this.isContactInfoVisible = true;
        this.isLoadingContactInfo = false;
      },
      error: (error) => {
        this.isLoadingContactInfo = false;
        if (error.status === 401) {
          this.router.navigate(['/login']);
          return;
        }

        this.notificationService.error(error.error?.message || 'Kunne ikke hente kontaktoplysninger');
      }
    });
  }
}



