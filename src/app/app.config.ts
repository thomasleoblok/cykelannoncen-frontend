import { ApplicationConfig, APP_INITIALIZER, LOCALE_ID, provideZoneChangeDetection, importProvidersFrom } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localeDa from '@angular/common/locales/da';

registerLocaleData(localeDa);

import { routes } from './app.routes';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { authInterceptor } from './interceptors/auth.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { loadingInterceptor } from './interceptors/loading.interceptor';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { FeatureToggleService } from './services/feature-toggle.service';
import { provideClientHydration } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }), 
    provideRouter(routes, withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })), 
    provideAnimationsAsync(), 
    importProvidersFrom(MatSnackBarModule),
    provideHttpClient(
      withInterceptors([loadingInterceptor, authInterceptor, errorInterceptor]),
      withFetch()
    ),
    { provide: LOCALE_ID, useValue: 'da-DK' },
    {
      provide: APP_INITIALIZER,
      useFactory: (fts: FeatureToggleService) => () => fts.load(),
      deps: [FeatureToggleService],
      multi: true
    }, provideClientHydration()
  ]
};
