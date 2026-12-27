import { HttpInterceptorFn } from '@angular/common/http';

/**
 * HTTP Interceptor that adds JWT token to all outgoing requests
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Instead of using localStorage token and Authorization header,
  // we rely on HttpOnly cookies set by the backend.
  // We simply include credentials on all requests to our own API.
  const clonedRequest = req.clone({
    withCredentials: true
  });
  
  return next(clonedRequest);
};
