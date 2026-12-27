import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminConfigHealth, AdminOverview, AdminStats, ApiResponse } from '../models/admin.model';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  private readonly apiUrl = `${this.baseUrl}/api/v1/admin`;

  constructor(private http: HttpClient) {}

  getConfigHealth(): Observable<ApiResponse<AdminConfigHealth>> {
    return this.http.get<ApiResponse<AdminConfigHealth>>(`${this.apiUrl}/health/config`);
  }

  getStats(): Observable<ApiResponse<AdminStats>> {
    return this.http.get<ApiResponse<AdminStats>>(`${this.apiUrl}/stats`);
  }

  getOverview(): Observable<ApiResponse<AdminOverview>> {
    return this.http.get<ApiResponse<AdminOverview>>(`${this.apiUrl}/overview`);
  }
}
