import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { shareReplay } from 'rxjs/operators';
import { Ad, AdType } from '../models/ad.model';
import { environment } from '../../environments/environment';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PagedResponse<T> {
  data: T[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalRecords: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface AdTypeFeatures {
  maxImages: number;
  listingDays: number;
  price: number;
  isFeatured: boolean;
  highlightedBadge: boolean;
  searchPriority: number;
  refreshesPerWeek: number;
  socialMediaPromotion: boolean;
}

export interface AdTypeInfo {
  type: string;
  value: number;
  features: AdTypeFeatures;
  description: string;
  price: number;
  originalPrice: number;
  renewalPrice: number;
}

export interface AdContactInfo {
  adId: number;
  sellerUserId: number;
  email: string;
  phoneNumber?: string;
}

export interface PaymentResponse {
  paymentId: string;
  adId: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  purpose: string;
  status: string;
  requiresUserAction: boolean;
  checkoutUrl?: string;
  processedAt: string;
  providerStatus: string;
}

export interface AdReportRequest {
  reason?: string;
  sourcePage?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  private apiUrl = `${this.baseUrl}/api/v1`;
  private adRequestCache = new Map<string, Observable<ApiResponse<PagedResponse<Ad>>>>();

  constructor(private http: HttpClient) { }

  // Get all available ad types
  getAdTypes(): Observable<AdTypeInfo[]> {
    return this.http.get<AdTypeInfo[]>(`${this.apiUrl}/adtypes`);
  }

  // Get all ads with filtering and pagination
  getAds(params?: {
    searchTerm?: string;
    city?: string;
    minPrice?: number;
    maxPrice?: number;
    brand?: string;
    model?: string;
    type?: number;
    types?: number[];
    condition?: number;
    conditions?: number[];
    minYear?: number;
    maxYear?: number;
    status?: string;
    featured?: boolean;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<ApiResponse<PagedResponse<Ad>>> {
    let httpParams = new HttpParams();
    
    if (params) {
      Object.keys(params).forEach(key => {
        const value = (params as any)[key];
        if (value !== null && value !== undefined) {
          // Handle arrays (types, conditions)
          if (Array.isArray(value)) {
            value.forEach(v => {
              httpParams = httpParams.append(key, v.toString());
            });
          } else {
            httpParams = httpParams.set(key, value.toString());
          }
        }
      });
    }
    
  const cacheKey = httpParams.toString();
  if (this.adRequestCache.has(cacheKey)) {
    return this.adRequestCache.get(cacheKey)!;
  }
  
  const request$ = this.http.get<ApiResponse<PagedResponse<Ad>>>(`${this.apiUrl}/ads`, { params: httpParams }).pipe(
    shareReplay(1)
  );
  
  this.adRequestCache.set(cacheKey, request$);
  setTimeout(() => this.adRequestCache.delete(cacheKey), 5000); // cache clears after 5s
  
  return request$;
}

  getAd(id: number): Observable<ApiResponse<Ad>> {
    return this.http.get<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}`);
  }

  getAdBySlug(slug: string): Observable<ApiResponse<Ad>> {
    return this.http.get<ApiResponse<Ad>>(`${this.apiUrl}/ads/slug/${slug}`);  
  }

  // Get seller contact info for an ad (requires authentication)
  getAdContactInfo(adId: number): Observable<ApiResponse<AdContactInfo>> {
    return this.http.get<ApiResponse<AdContactInfo>>(`${this.apiUrl}/ads/${adId}/contact`);
  }

  // Get user's own ads (requires authentication)
  getMyAds(): Observable<ApiResponse<Ad[]>> {
    return this.http.get<ApiResponse<Ad[]>>(`${this.apiUrl}/ads/my-ads`);
  }

  // Get ads for a specific user
  getUserAds(userId: number): Observable<ApiResponse<Ad[]>> {
    return this.http.get<ApiResponse<Ad[]>>(`${this.apiUrl}/ads/user/${userId}`);
  }

  // Create a new ad (requires authentication)
  createAd(adData: any): Observable<ApiResponse<Ad>> {
    return this.http.post<ApiResponse<Ad>>(`${this.apiUrl}/ads`, adData);
  }

  // Update an existing ad (requires authentication)
  updateAd(id: number, adData: any): Observable<ApiResponse<Ad>> {
    return this.http.put<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}`, adData);
  }

  // Delete an ad (requires authentication)
  deleteAd(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/ads/${id}`);
  }

  // Activate an ad (requires authentication)
  activateAd(id: number): Observable<ApiResponse<Ad>> {
    return this.http.patch<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}/activate`, {});
  }

  // Deactivate an ad (requires authentication)
  deactivateAd(id: number): Observable<ApiResponse<Ad>> {
    return this.http.patch<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}/deactivate`, {});
  }

  // Mark an ad as sold (requires authentication)
  markAdAsSold(id: number): Observable<ApiResponse<Ad>> {
    return this.http.patch<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}/sold`, {});
  }

  // Renew an ad (extends expiration, requires payment and authentication)
  renewAd(id: number, paymentId: string): Observable<ApiResponse<Ad>> {
    return this.http.post<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}/renew`, { paymentId });
  }

  // Upgrade an ad to a higher tier (requires payment and authentication)
  upgradeAd(id: number, newType: AdType, paymentId: string): Observable<ApiResponse<Ad>> {
    return this.http.post<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}/upgrade`, { newType, paymentId });
  }

  // Boost an ad (refresh listing visibility)
  boostAd(id: number, paymentId: string): Observable<ApiResponse<Ad>> {
    return this.http.post<ApiResponse<Ad>>(`${this.apiUrl}/ads/${id}/boost`, { paymentId });
  }

  // Process payment for an ad (runtime-profile controlled in backend)
  processPayment(adId: number, paymentData: any): Observable<ApiResponse<PaymentResponse>> {
    const idempotencyKey = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const storedDeviceIdKey = 'paymentDeviceId';
    const existingDeviceId = localStorage.getItem(storedDeviceIdKey);
    const deviceId = existingDeviceId
      ?? (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `device-${Date.now()}-${Math.random().toString(36).slice(2)}`);

    if (!existingDeviceId) {
      localStorage.setItem(storedDeviceIdKey, deviceId);
    }

    const headers = new HttpHeaders({
      'X-Idempotency-Key': idempotencyKey,
      'X-Device-Id': deviceId
    });

    return this.http.post<ApiResponse<PaymentResponse>>(`${this.apiUrl}/ads/${adId}/payment`, paymentData, { headers });
  }

  // Report ad anonymously
  reportAd(adId: number, payload: AdReportRequest): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/ads/${adId}/report`, payload);
  }

  // Get features for a specific ad type
  getAdTypeFeatures(adType: AdType): Observable<{ type: string; features: AdTypeFeatures }> {
    return this.http.get<{ type: string; features: AdTypeFeatures }>(`${this.apiUrl}/adtypes/${adType}`);
  }

  // Get featured ads (Premium and Quick only)
  getFeaturedAds(): Observable<Ad[]> {
    return this.http.get<Ad[]>(`${this.apiUrl}/adtypes/featured`);
  }
}
