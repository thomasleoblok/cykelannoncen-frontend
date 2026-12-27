import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from '../../shared.module';
import { AuthService } from '../../services/auth.service';
import { UserService } from '../../services/user.service';
import { AdService } from '../../services/ad.service';
import { User } from '../../models/user.model';
import { Ad, AdStatus } from '../../models/ad.model';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../services/notification.service';
import { AdActionType, AdManagementService } from '../../services/ad-management.service';
import { UserContactInfo } from '../../services/user.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './user-profile.component.html',
  styleUrl: './user-profile.component.scss'
})
export class UserProfileComponent implements OnInit {
  readonly AdStatus = AdStatus;
  userId!: number;
  loggedInUserId: number | null = null;
  userProfile: User | null = null;
  activeAds: Ad[] = [];
  isOwnProfile: boolean = false;
  loading: boolean = true;
  error: string = '';
  isContactInfoVisible: boolean = false;
  isLoadingContactInfo: boolean = false;
  isEditing: boolean = false;
  editForm!: FormGroup;
  isSaving: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private userService: UserService,
    private adService: AdService,
    private notificationService: NotificationService,
    private adManagementService: AdManagementService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    // Get the ID from the route parameter
    const userIdParam = this.route.snapshot.paramMap.get('id');
    this.userId = userIdParam ? parseInt(userIdParam, 10) : 0;
    
    // Get the currently logged-in user ID
    this.loggedInUserId = this.authService.getLoggedInUserId();

    // Check if this profile belongs to the logged-in user
    this.isOwnProfile = (this.userId === this.loggedInUserId);

    if (this.userId > 0) {
      this.loadUserProfile();
      this.loadUserAds();
    } else {
      this.error = 'Bruger ikke fundet';
      this.loading = false;
    }
  }

  loadUserProfile(): void {
    this.userService.getUserProfileById(this.userId.toString()).subscribe({
      next: (response) => {
        if (response.success) {
          this.userProfile = response.data;
        } else {
          this.error = 'Kunne ikke hente brugerprofil';
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading user profile:', error);
        this.error = 'Kunne ikke hente brugerprofil';
        this.loading = false;
      }
    });
  }

  startEdit(): void {
    if (!this.userProfile) return;

    const cityPattern = /^[a-zA-ZæøåÆØÅ\s-]+$/;

    this.editForm = this.fb.group({
      firstName: [this.userProfile.firstName, [Validators.required, Validators.maxLength(50)]],
      lastName: [this.userProfile.lastName, [Validators.required, Validators.maxLength(50)]],
      email: [this.userProfile.email, [Validators.required, Validators.email]],
      phoneNumber: [this.userProfile.phoneNumber, [Validators.required]],
      city: [this.userProfile.city, [Validators.required, Validators.pattern(cityPattern)]]
    });

    this.isEditing = true;
  }

  cancelEdit(): void {
    this.isEditing = false;
    this.editForm.reset();
  }

  saveProfile(): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    const userData = { ...this.editForm.value };

    this.userService.updateUser(this.userId, userData).subscribe({
      next: (response) => {
        if (response.success) {
          this.userProfile = { ...this.userProfile, ...userData };
          this.notificationService.success('Profil opdateret succesfuldt');
          this.isEditing = false;
        } else {
          const msg = (response as any).errors?.length
            ? (response as any).errors.join('\n')
            : (response.message || 'Kunne ikke opdatere profil');
          this.notificationService.error(msg);
        }
        this.isSaving = false;
      },
      error: (error) => {
        console.error('Error updating profile:', error);
        const apiErrors: string[] | undefined = error.error?.errors;
        if (apiErrors && apiErrors.length > 0) {
          this.notificationService.error(apiErrors.join('\n'));
        } else {
          this.notificationService.error(error.error?.message || 'Der skete en fejl under opdatering af profilen');
        }
        this.isSaving = false;
      }
    });
  }

  loadUserAds(): void {
    const adsRequest$ = this.isOwnProfile
      ? this.adService.getMyAds()
      : this.adService.getUserAds(this.userId);

    adsRequest$.subscribe({
      next: (response) => {
        if (response.success) {
          this.activeAds = this.isOwnProfile
            ? response.data
            : response.data.filter(ad => ad.status === AdStatus.Active);
        }
      },
      error: (error) => {
        console.error('Error loading user ads:', error);
      }
    });
  }

  viewAd(adId: number | string): void {
    this.router.navigate(['/ad', adId]);
  }

  goToMessages(): void {
    this.router.navigate(['/messages']);
  }

  revealContactInfo(): void {
    if (!this.userProfile) {
      return;
    }

    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    if (this.isContactInfoVisible || this.isLoadingContactInfo) {
      return;
    }

    this.isLoadingContactInfo = true;
    this.userService.getUserContactInfo(this.userId).subscribe({
      next: (response) => {
        if (!response.success || !this.userProfile) {
          this.notificationService.error('Kunne ikke hente kontaktoplysninger');
          this.isLoadingContactInfo = false;
          return;
        }

        const contactInfo = response.data as UserContactInfo;
        this.userProfile.email = contactInfo.email;
        this.userProfile.phoneNumber = contactInfo.phoneNumber || '';
        this.isContactInfoVisible = true;
        this.isLoadingContactInfo = false;
      },
      error: (error) => {
        this.isLoadingContactInfo = false;
        if (error.status === 401) {
          this.router.navigate(['/login']);
          return;
        }

        this.notificationService.error(error.error?.message || 'Kunne ikke hente kontaktoplysninger');
      }
    });
  }

  getDaysUntilExpiry(ad: Ad): number | null {
    return this.adManagementService.getDaysUntilExpiry(ad);
  }

  getExpiryText(ad: Ad): string {
    return this.adManagementService.getExpiryText(ad);
  }

  canManageAd(ad: Ad): boolean {
    return this.isOwnProfile && ad.status !== AdStatus.Sold;
  }

  canDeleteAd(): boolean {
    return this.isOwnProfile;
  }

  boostAd(ad: Ad): void {
    this.goToCheckout(ad, 'boost');
  }

  renewAd(ad: Ad): void {
    this.goToCheckout(ad, 'renew');
  }

  upgradeAd(ad: Ad): void {
    if (this.adManagementService.getUpgradeTarget(ad) === null) {
      this.notificationService.info('Annoncen er allerede Premium');
      return;
    }

    this.goToCheckout(ad, 'upgrade');
  }

  setAdAsSold(ad: Ad): void {
    if (ad.status === AdStatus.Sold) {
      return;
    }

    const confirmed = confirm('Er du sikker på, at du vil markere annoncen som solgt?');
    if (!confirmed) {
      return;
    }

    this.adService.markAdAsSold(ad.adId).subscribe({
      next: (response) => {
        if (!response.success) {
          this.notificationService.error('Kunne ikke sætte annoncen som solgt');
          return;
        }

        this.notificationService.success('Annonce er sat som solgt');
        this.loadUserAds();
      },
      error: () => {
        this.notificationService.error('Kunne ikke sætte annoncen som solgt');
      }
    });
  }

  deleteAd(ad: Ad): void {
    const confirmed = confirm('Er du sikker på, at du vil slette annoncen? Denne handling kan ikke fortrydes.');
    if (!confirmed) {
      return;
    }

    this.adService.deleteAd(ad.adId).subscribe({
      next: () => {
        this.notificationService.success('Annonce slettet');
        this.loadUserAds();
      },
      error: () => {
        this.notificationService.error('Kunne ikke slette annoncen');
      }
    });
  }

  deleteProfile(): void {
    const confirmed = confirm('Er du sikker på, at du vil slette din profil? Dette vil slette alle dine annoncer, billeder, beskeder og al anden data. Denne handling kan IKKE fortrydes.');
    if (!confirmed) {
      return;
    }

    this.userService.deleteUser(this.userId).subscribe({
      next: () => {
        this.notificationService.success('Din profil og alle tilhørende data er blevet slettet.');
        this.authService.logout();
        this.router.navigate(['/']);
      },
      error: (error) => {
        console.error('Error deleting profile:', error);
        this.notificationService.error('Der opstod en fejl under sletning af profilen.');
      }
    });
  }

  private goToCheckout(ad: Ad, action: AdActionType): void {
    this.router.navigate(['/ad-checkout'], {
      queryParams: {
        action,
        adIds: ad.adId
      }
    });
  }
}
