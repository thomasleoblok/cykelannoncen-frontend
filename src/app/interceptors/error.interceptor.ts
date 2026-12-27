import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../services/notification.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notificationService = inject(NotificationService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Der opstod en ukendt fejl';
      const errorType = error.status;

      // Handle specific error codes
      switch (errorType) {
        case 400:
          // Bad Request - often validation errors
          if (error.error?.errors) {
            // Concatenate validation errors if structured
            const details = Object.values(error.error.errors).flat().join(', ');
            errorMessage = `Fejl i indtastning: ${details}`;
          } else {
            errorMessage = error.error?.message || 'Ugyldig forespørgsel';
          }
          break;

        case 401:
          // Unauthorized - Token expired or invalid
            errorMessage = 'Din session er udløbet. Log venligst ind igen.';
            // Clear any stored token
            localStorage.removeItem('token');
            // Clear logged in user to prevent redirect loop
            localStorage.removeItem('loggedInUser');
          // Redirect to login page
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
          break;

        case 403:
          // Forbidden
          errorMessage = 'Du har ikke rettigheder til denne handling.';
          break;

        case 404:
          // Not Found
          errorMessage = 'Ressourcen blev ikke fundet.';
          break;
        
        case 429:
          // Too Many Requests
          errorMessage = 'Du sender for mange forespørgsler. Vent venligst.';
          break;

        case 500:
          // Server Error
          errorMessage = 'Der skete en fejl på serveren. Prøv igen senere.';
          break;
          
        case 0:
          // Network Error
          errorMessage = 'Ingen forbindelse til serveren. Tjek dit internet.';
          break;

        default:
          errorMessage = error.error?.message || `Der opstod en fejl (${error.status})`;
      }

      // Show snackbar for user feedback
      // Don't show for 404 on certain paths if handled by components, but generally safe here
      notificationService.error(errorMessage);

      // Re-throw the error so components can handle specific cases if needed
      return throwError(() => error);
    })
  );
};
