import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class FeatureToggleService {
  private toggles: Record<string, boolean> = {};
  private loaded = false;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  private readonly CACHE_KEY = 'feature_toggles_cache';
  private readonly CACHE_TTL_MS = 15 * 60 * 1000; // 15 min cache

  async load(): Promise<void> {
    try {
      if (isPlatformBrowser(this.platformId)) {
        const cachedStr = localStorage.getItem(this.CACHE_KEY);
        if (cachedStr) {
          const cached = JSON.parse(cachedStr);
          if (Date.now() - cached.timestamp < this.CACHE_TTL_MS) {
            this.toggles = cached.data;
            this.loaded = true;
            return;
          }
        }
      }

      const response = await firstValueFrom(
        this.http.get<ApiResponse<Record<string, boolean>>>(`${environment.apiBaseUrl}/api/v1/feature-toggles`)
      );
      if (response?.success && response.data) {
        this.toggles = response.data;
        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem(this.CACHE_KEY, JSON.stringify({
            data: response.data,
            timestamp: Date.now()
          }));
        }
      }
    } catch {
      // Silently fallback — all toggles default to false
    }
    this.loaded = true;
  }

  isEnabled(key: string): boolean {
    return this.toggles[key] === true;
  }

  isCampaignActive(): boolean {
    return this.isEnabled('Campaign:Active');
  }
}
