import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs/operators';
import { LoadingService } from '../services/loading.service';

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loadingService = inject(LoadingService);
  
  if (!req.url.includes('/api/v1/images/delete') && !req.url.includes('/api/v1/images/upload-multiple')) { loadingService.show(); }

  return next(req).pipe(
    finalize(() => { if (!req.url.includes('/api/v1/images/delete') && !req.url.includes('/api/v1/images/upload-multiple')) { loadingService.hide(); } })
  );
};


