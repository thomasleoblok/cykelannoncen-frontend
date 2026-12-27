import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, AsyncPipe } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';
import { LoadingService } from './services/loading.service';
import { FooterComponent } from './components/footer/footer.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SharedModule } from './shared.module';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    FooterComponent,
    NavbarComponent,
    MatToolbarModule,
    MatProgressBarModule,
    SharedModule,
    AsyncPipe
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  title = 'Cykelannoncen';
  showConsentBanner = false;
  private readonly consentStorageKey = 'necessaryCookiesConsentAccepted';

  navbarOpen = false;
  
  accountWarningMessage: string | null = null;
  showResendVerification = false;
  isResending = false;

  constructor(
    private authService: AuthService, 
    private router: Router,
    private snackBar: MatSnackBar,
    public loadingService: LoadingService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    // Authentication is now handled by AuthService with real backend
  }

  ngOnInit() {
      this.initializeConsentBanner();
      this.checkAccountStatus();

      this.router.events.subscribe((event) => {
          if (!(event instanceof NavigationEnd)) {
              return;
          }
          if (isPlatformBrowser(this.platformId)) {
            window.scrollTo(0, 0);
          }
      });
  }

  private checkAccountStatus(): void {
    this.authService.globalUser.subscribe(user => {
      this.accountWarningMessage = null;
      this.showResendVerification = false;
      if (!user) return;

      const now = new Date();
      
      // Check unverified email (30 days limit)
      if (!user.emailVerified) {
        const createdAt = new Date(user.createdAt);
        const daysSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
        const daysLeft = 30 - daysSinceCreation;
        
        if (daysLeft <= 10 && daysLeft > 0) {
          this.accountWarningMessage = `Husk at aktivere din konto! Din profil slettes om ${daysLeft} dag${daysLeft === 1 ? '' : 'e'}, hvis e-mailen ikke er bekræftet.`;
          this.showResendVerification = true;
          return;
        }
      }

      // Check inactivity (730 days limit)
      const lastActive = user.lastLoginAt ? new Date(user.lastLoginAt) : new Date(user.createdAt);
      const daysSinceActive = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
      const inactiveDaysLeft = 730 - daysSinceActive;

      if (inactiveDaysLeft <= 10 && inactiveDaysLeft > 0) {
        this.accountWarningMessage = `Din konto har været inaktiv længe og slettes om ${inactiveDaysLeft} dag${inactiveDaysLeft === 1 ? '' : 'e'}. Log ind igen for at beholde den.`;
      }
    });
  }

  resendVerification(): void {
    const user = this.authService.currentUserValue;
    if (!user || !user.email) return;

    this.isResending = true;
    this.authService.resendVerificationEmail(user.email).subscribe({
      next: () => {
        this.isResending = false;
        this.snackBar.open('Verificeringsmail er sendt igen. Tjek din indbakke.', 'Luk', { duration: 5000 });
      },
      error: (err) => {
        this.isResending = false;
        const msg = err.error?.message || 'Der opstod en fejl. Prøv igen senere.';
        this.snackBar.open(msg, 'Luk', { duration: 5000 });
      }
    });
  }

    acceptNecessaryCookies(): void {
      try {
        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem(this.consentStorageKey, 'true');
        }
      } catch {
      }

      this.showConsentBanner = false;
    }

    private initializeConsentBanner(): void {
      try {
        if (isPlatformBrowser(this.platformId)) {
          const consent = localStorage.getItem(this.consentStorageKey);
          this.showConsentBanner = consent !== 'true';
        } else {
          this.showConsentBanner = false;
        }
      } catch {
        this.showConsentBanner = true;
      }
    }

}
 