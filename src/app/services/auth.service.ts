// src/app/services/auth.service.ts

import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { User } from '../models/user.model';
import { UserDto, LoginRequest, LoginResponse, UserCreateRequest, UserUpdateRequest } from '../models/auth.model';
import { BehaviorSubject, Observable, tap, map, catchError, throwError } from 'rxjs';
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
export class AuthService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  private apiUrl = `${this.baseUrl}/api/v1/users`;
  private userSubject: BehaviorSubject<UserDto | null>;
  public globalUser: Observable<UserDto | null>;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    let user: UserDto | null = null;
    
    if (isPlatformBrowser(this.platformId)) {
      const storedUser = localStorage.getItem('loggedInUser');
      if (storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          // Validate that the stored user has the correct UserDto format
          if (this.isValidUserDto(parsedUser)) {
            user = parsedUser;
            
          } else {
            console.warn('AuthService - Invalid user format in localStorage, clearing...', parsedUser);
            // Clear invalid old format data
            localStorage.removeItem('loggedInUser');
            localStorage.removeItem('token');
          }
        } catch (error) {
          console.error('AuthService - Failed to parse user from localStorage:', error);
          localStorage.removeItem('loggedInUser');
          localStorage.removeItem('token');
        }
      }
    }
    
    this.userSubject = new BehaviorSubject<UserDto | null>(user);
    this.globalUser = this.userSubject.asObservable();
  }

  // Verify email token
  verifyEmail(token: string): Observable<ApiResponse<string>> {
    return this.http.get<ApiResponse<string>>(`${this.baseUrl}/api/v1/auth/verify-email?token=${token}`);
  }

  public get currentUserValue(): UserDto | null {
    return this.userSubject.value;
  }

  /**
   * Validate that the user object has the correct UserDto format
   */
  private isValidUserDto(user: any): user is UserDto {
    return (
      user &&
      typeof user.userId === 'number' &&
      typeof user.firstName === 'string' &&
      typeof user.lastName === 'string' &&
      typeof user.email === 'string' &&
      typeof user.city === 'string'
    );
  }

  /**
   * Authenticate user and get JWT token
   */
  login(email: string, password: string): Observable<LoginResponse> {
    const request: LoginRequest = { email, password };
    
    return this.http.post<ApiResponse<LoginResponse>>(`${this.apiUrl}/login`, request)
      .pipe(
        map(response => {
          if (response.success && response.data) {
          // Keep user in localStorage, handled auth implicitly via HttpOnly Cookie
          localStorage.setItem('loggedInUser', JSON.stringify(response.data.user));
          this.userSubject.next(response.data.user);
          return response.data;
        }
        console.error('AuthService.login() - Response missing success or data');
        throw new Error(response.message || 'Login failed');
      }),
      catchError(error => {
        console.error('AuthService.login() - Caught error:', error);

        // Clear any cached user data on error
        localStorage.removeItem('loggedInUser');
        this.userSubject.next(null);
        
        // Return a proper error that includes status code
        const errorMessage = error.error?.message || error.statusText || 'Login failed';
        return throwError(() => new Error(errorMessage));
      })
    );
  }

  /**
   * Register a new user
   */
  register(request: UserCreateRequest): Observable<LoginResponse> {
    
    return this.http.post<ApiResponse<LoginResponse>>(this.apiUrl, request)
      .pipe(
        map(response => {
          if (response.success && response.data) {
            // Store token and user in localStorage
              // localStorage.setItem('token', response.data.token);
            localStorage.setItem('loggedInUser', JSON.stringify(response.data.user));
            this.userSubject.next(response.data.user);
            return response.data;
          }
          console.error('AuthService.register() - Response missing success or data');
          throw new Error(response.message || 'Registration failed');
        }),
        catchError(error => {
          console.error('AuthService.register() - Error:', error);
          console.error('AuthService.register() - Error status:', error.status);
          console.error('AuthService.register() - Error body:', error.error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Update user profile
   */
  updateUser(userId: number, request: UserUpdateRequest): Observable<UserDto> {
    return this.http.put<ApiResponse<UserDto>>(`${this.apiUrl}/${userId}`, request)
      .pipe(
        map(response => {
          if (response.success && response.data) {
            // Update stored user
            localStorage.setItem('loggedInUser', JSON.stringify(response.data));
            this.userSubject.next(response.data);
            return response.data;
          }
          throw new Error(response.message || 'Update failed');
        }),
        catchError(error => {
          console.error('Update error:', error);
          return throwError(() => error);
        })
      );
  }

  /**
   * Get currently logged in user
   */
  getLoggedInUser(): Observable<UserDto | null> {
    return this.globalUser;
  }

  /**
   * Get logged in user ID
   */
  getLoggedInUserId(): number | null {
    const user = this.userSubject.value;
    return user ? user.userId : null;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    const user = localStorage.getItem('loggedInUser');
    return !!user;
  }

  hasRole(role: string): boolean {
    const userJson = localStorage.getItem('loggedInUser');
    if (!userJson) {
      return false;
    }

    try {
      const user = JSON.parse(userJson);
      if (!user.role) return false;
      return user.role.toLowerCase() === role.toLowerCase();
    } catch {
      return false;
    }
  }

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/api/v1/auth/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/api/v1/auth/reset-password`, { token, newPassword });
  }

  isAdmin(): boolean {
    return this.hasRole('Admin');
  }

  /**
   * Logout user
   */
  logout(): void {
  localStorage.removeItem('loggedInUser');
  this.userSubject.next(null);
  
  // Also call the backend logout endpoint to clear the HttpOnly cookie
  this.http.post(`${this.apiUrl}/logout`, {}, { withCredentials: true }).subscribe({
    error: (e) => console.error('Error logging out from server:', e)
  });
}

  /**
   * Resend verification email
   */
  resendVerificationEmail(email: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/api/v1/auth/resend-verification`, { email });
  }

  private getTokenPayload(): Record<string, any> | null {
    const token = this.normalizeToken(localStorage.getItem('token'));
    if (!token) {
      return null;
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const decoded = atob(padded);
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }

  private normalizeToken(rawToken: string | null): string | null {
    if (!rawToken) {
      return null;
    }

    let token = rawToken.trim();

    if (token.startsWith('"') && token.endsWith('"')) {
      token = token.slice(1, -1);
    }

    if (token.toLowerCase().startsWith('bearer ')) {
      token = token.slice(7).trim();
    }

    return token.length > 0 ? token : null;
  }
}
