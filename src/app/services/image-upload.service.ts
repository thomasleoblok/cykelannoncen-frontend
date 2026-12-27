import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MultipleImageUploadResponse {
  imageUrls: string[];
  successCount: number;
  failedCount: number;
  errors: string[];
}

@Injectable({
  providedIn: 'root'
})
export class ImageUploadService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  private apiUrl = `${this.baseUrl}/api/v1/images`;

  constructor(private http: HttpClient) {}

  uploadMultipleImages(adId: number, files: File[]): Observable<MultipleImageUploadResponse> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file, file.name);
    }

    return this.http.post<MultipleImageUploadResponse>(`${this.apiUrl}/upload-multiple/${adId}`, formData);
  }

  getAdImages(adId: number): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/${adId}`);
  }

  deleteImage(adId: number, imageUrl: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/delete/${adId}`, {
      body: { imageUrl }
    });
  }
}
