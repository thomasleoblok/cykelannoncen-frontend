import { Component, OnInit } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { Ad } from '../../models/ad.model';
import { FavoriteService } from '../../services/favorite.service';
import { Router } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AdMiniCardComponent } from '../ad-mini-card/ad-mini-card.component';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-favorites-list',
  standalone: true,
  imports: [SharedModule, MatProgressSpinnerModule, AdMiniCardComponent],
  templateUrl: './favorites-list.component.html',
  styleUrl: './favorites-list.component.scss'
})
export class FavoritesListComponent implements OnInit {
  favorites: Ad[] = [];
  loading: boolean = true;
  error: string = '';

  constructor(
    private favoriteService: FavoriteService,
    private router: Router,
    private notificationService: NotificationService
  ) { }

  ngOnInit(): void {
    this.loadFavorites();
  }

  loadFavorites(): void {
    this.loading = true;
    this.error = '';

    this.favoriteService.getFavorites().subscribe({
      next: (response) => {
        if (response.success) {
          this.favorites = response.data;
        } else {
          this.error = response.message || 'Kunne ikke hente favoritter';
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading favorites:', error);
        if (error.status === 401) {
          this.error = 'Du skal være logget ind for at se favoritter';
          this.router.navigate(['/login']);
        } else {
          this.error = 'Kunne ikke hente favoritter';
        }
        this.loading = false;
      }
    });
  }

  removeFavorite(ad: Ad, event: Event): void {
    event.stopPropagation();
    
    if (!confirm('Er du sikker på, at du vil fjerne denne annonce fra favoritter?')) {
      return;
    }

    this.favoriteService.removeFavorite(ad.adId).subscribe({
      next: (response) => {
        if (response.success) {
          this.favorites = this.favorites.filter(f => f.adId !== ad.adId);
        }
      },
      error: (error) => {
        console.error('Error removing favorite:', error);
        this.notificationService.error('Kunne ikke fjerne favorit');
      }
    });
  }

  navigateToAd(adId: number | string): void {
    this.router.navigate(['/ad', adId]);
  }
}
