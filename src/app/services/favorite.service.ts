import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Ad } from '../models/ad.model';
import { environment } from '../../environments/environment';

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class FavoriteService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  private apiUrl = `${this.baseUrl}/api/v1/favorites`;

  constructor(private http: HttpClient) { }

  /**
   * Get all favorites for the logged-in user
   */
  getFavorites(): Observable<ApiResponse<Ad[]>> {
    return this.http.get<ApiResponse<Ad[]>>(this.apiUrl);
  }

  /**
   * Check if an ad is favorited
   */
  checkFavorite(adId: number): Observable<ApiResponse<boolean>> {
    return this.http.get<ApiResponse<boolean>>(`${this.apiUrl}/check/${adId}`);
  }

  /**
   * Add an ad to favorites
   */
  addFavorite(adId: number): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.apiUrl}/${adId}`, {});
  }

  /**
   * Remove an ad from favorites
   */
  removeFavorite(adId: number): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(`${this.apiUrl}/${adId}`);
  }

  /**
   * Toggle favorite status for an ad
   */
  toggleFavorite(adId: number, isFavorited: boolean): Observable<ApiResponse<string>> {
    return isFavorited ? this.removeFavorite(adId) : this.addFavorite(adId);
  }
}
