import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '../../shared.module';
import { Ad, AdStatus } from '../../models/ad.model';
import { AdService } from '../../services/ad.service';
import { NotificationService } from '../../services/notification.service';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { AdActionType, AdManagementService } from '../../services/ad-management.service';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

interface PaymentHistoryItem {
  id: string;
  adId: number;
  adTitle: string;
  purpose: 'boost' | 'renew' | 'upgrade' | 'oprettelse' | string;
  paymentMethod: string;
  amount: number;
  createdAt: string;
  status: 'Completed' | 'Failed' | string;
}

type AdFilter = 'all' | 'active' | 'expiring' | 'expired' | 'sold';

@Component({
  selector: 'app-my-ads',
  standalone: true,
  imports: [CommonModule, SharedModule, MatButtonToggleModule, MatCheckboxModule],
  templateUrl: './my-ads.component.html',
  styleUrl: './my-ads.component.scss'
})
export class MyAdsComponent implements OnInit {
  readonly AdStatus = AdStatus;
  ads: Ad[] = [];
  loading = true;
  processingAdId: number | null = null;
  isBatchProcessing = false;

  filter: AdFilter = 'all';
  selectedAdIds = new Set<number>();
  paymentHistory: PaymentHistoryItem[] = [];

  private get paymentHistoryKey(): string {
    const user = this.authService.currentUserValue;
    return user ? `paymentHistory_${user.userId}` : 'paymentHistory_guest';
  }

  constructor(
    private adService: AdService,
    private notificationService: NotificationService,
    private adManagementService: AdManagementService,
    private router: Router,
    private authService: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadAds();
    this.loadPaymentHistory();
  }

  get filteredAds(): Ad[] {
    switch (this.filter) {
      case 'active':
        return this.ads.filter(ad => ad.status === AdStatus.Active && !this.isExpired(ad));
      case 'expiring':
        return this.ads.filter(ad => {
          const days = this.daysUntilExpiry(ad);
          return days !== null && days <= 7 && days >= 0;
        });
      case 'expired':
        return this.ads.filter(ad => this.isExpired(ad));
      case 'sold':
        return this.ads.filter(ad => ad.status === AdStatus.Sold);
      default:
        return this.ads;
    }
  }

  loadAds(): void {
    this.loading = true;
    this.adService.getMyAds().subscribe({
      next: (response) => {
        this.ads = response.success ? response.data : [];
        this.loading = false;
      },
      error: () => {
        this.notificationService.error('Kunne ikke hente dine annoncer');
        this.loading = false;
      }
    });
  }

  setFilter(filter: AdFilter): void {
    this.filter = filter;
    this.selectedAdIds.clear();
  }

  toggleAdSelection(adId: number, checked: boolean): void {
    if (checked) {
      this.selectedAdIds.add(adId);
    } else {
      this.selectedAdIds.delete(adId);
    }
  }

  openAdDetails(adId: number | string): void {
    this.router.navigate(['/ad', adId]);
  }

  isSelected(adId: number): boolean {
    return this.selectedAdIds.has(adId);
  }

  toggleSelectAll(checked: boolean): void {
    this.selectedAdIds.clear();
    if (checked) {
      this.filteredAds.forEach(ad => this.selectedAdIds.add(ad.adId));
    }
  }

  hasSelection(): boolean {
    return this.selectedAdIds.size > 0;
  }

  hasUpgradeableSelection(): boolean {
    return this.ads.some(ad => this.selectedAdIds.has(ad.adId) && String(ad.adType || '').toLowerCase() !== 'premium' && String(ad.adType) !== '2');
  }

  async batchBoost(): Promise<void> {
    this.goToCheckout('boost');
  }

  async batchRenew(): Promise<void> {
    this.goToCheckout('renew');
  }

  async batchUpgrade(): Promise<void> {
    this.goToCheckout('upgrade');
  }

  async batchSetAsSold(): Promise<void> {
    if (!this.hasSelection() || this.isBatchProcessing) {
      return;
    }

    const selectedAds = this.ads.filter(ad => this.selectedAdIds.has(ad.adId));
    const eligibleAds = selectedAds.filter(ad => ad.status !== AdStatus.Sold);

    if (eligibleAds.length === 0) {
      this.notificationService.warning('Valgte annoncer er allerede markeret som solgt.');
      return;
    }

    const confirmed = confirm(`Markér ${eligibleAds.length} annonce(r) som solgt?`);
    if (!confirmed) {
      return;
    }

    this.isBatchProcessing = true;
    let successCount = 0;

    for (const ad of eligibleAds) {
      try {
        const response = await firstValueFrom(this.adService.markAdAsSold(ad.adId));
        if (response.success) {
          successCount++;
        }
      } catch {
      }
    }

    this.isBatchProcessing = false;
    this.selectedAdIds.clear();
    this.notificationService.success(`${successCount} annonce(r) sat som solgt.`);
    this.loadAds();
  }

  async batchDelete(): Promise<void> {
    if (!this.hasSelection() || this.isBatchProcessing) {
      return;
    }

    const selectedAds = this.ads.filter(ad => this.selectedAdIds.has(ad.adId));
    if (selectedAds.length === 0) {
      this.notificationService.warning('Vælg mindst én annonce');
      return;
    }

    const confirmed = confirm(`Slet ${selectedAds.length} annonce(r)? Denne handling kan ikke fortrydes.`);
    if (!confirmed) {
      return;
    }

    this.isBatchProcessing = true;
    let successCount = 0;

    for (const ad of selectedAds) {
      try {
        await firstValueFrom(this.adService.deleteAd(ad.adId));
        successCount++;
      } catch {
      }
    }

    this.isBatchProcessing = false;
    this.selectedAdIds.clear();
    this.notificationService.success(`${successCount} annonce(r) slettet.`);
    this.loadAds();
  }

  private goToCheckout(action: AdActionType): void {
    if (!this.hasSelection()) {
      this.notificationService.warning('Vælg mindst én annonce');
      return;
    }

    let checkoutAdIds = Array.from(this.selectedAdIds);

    if (action === 'upgrade') {
      const selectedAds = this.ads.filter(ad => this.selectedAdIds.has(ad.adId));
      const eligibleAds = selectedAds.filter(ad => String(ad.adType || '').toLowerCase() !== 'premium' && String(ad.adType) !== '2');
      const skippedCount = selectedAds.length - eligibleAds.length;
      if (eligibleAds.length === 0) {
        this.notificationService.warning('Valgte annoncer er allerede Premium og kan ikke opgraderes.');
        return;
      }

      if (skippedCount > 0) {
        this.notificationService.info(`${skippedCount} Premium annonce(r) blev sprunget over.`);
      }

      checkoutAdIds = eligibleAds.map(ad => ad.adId);
    }

    const adIds = checkoutAdIds.join(',');
    this.router.navigate(['/ad-checkout'], { queryParams: { action, adIds } });
  }

  daysUntilExpiry(ad: Ad): number | null {
    return this.adManagementService.getDaysUntilExpiry(ad);
  }

  isExpired(ad: Ad): boolean {
    const days = this.daysUntilExpiry(ad);
    return days !== null && days < 0;
  }

  expiryLabel(ad: Ad): string {
    return this.adManagementService.getExpiryText(ad);
  }

  setAdAsSold(ad: Ad): void {
    if (ad.status === AdStatus.Sold || this.processingAdId === ad.adId) {
      return;
    }

    const confirmed = confirm('Er du sikker på, at du vil markere annoncen som solgt?');
    if (!confirmed) {
      return;
    }

    this.processingAdId = ad.adId;
    this.adService.markAdAsSold(ad.adId).subscribe({
      next: (response) => {
        this.processingAdId = null;
        if (!response.success) {
          this.notificationService.error('Kunne ikke sætte annoncen som solgt');
          return;
        }

        this.notificationService.success('Annonce er sat som solgt');
        this.loadAds();
      },
      error: () => {
        this.processingAdId = null;
        this.notificationService.error('Kunne ikke sætte annoncen som solgt');
      }
    });
  }

  deleteAd(ad: Ad): void {
    if (this.processingAdId === ad.adId) {
      return;
    }

    const confirmed = confirm('Er du sikker på, at du vil slette annoncen? Denne handling kan ikke fortrydes.');
    if (!confirmed) {
      return;
    }

    this.processingAdId = ad.adId;
    this.adService.deleteAd(ad.adId).subscribe({
      next: () => {
        this.processingAdId = null;
        this.notificationService.success('Annonce slettet');
        this.selectedAdIds.delete(ad.adId);
        this.loadAds();
      },
      error: () => {
        this.processingAdId = null;
        this.notificationService.error('Kunne ikke slette annoncen');
      }
    });
  }

  private loadPaymentHistory(): void {
    const user = this.authService.currentUserValue;
    if (user && user.userId) {
      this.http.get<{data: PaymentHistoryItem[]}>(`${environment.apiBaseUrl.replace(/\/$/, '')}/api/v1/Users/${user.userId}/payments`).subscribe({
        next: (res) => {
          if (res?.data) {
            this.paymentHistory = res.data;
          } else {
            this.paymentHistory = [];
          }
        },
        error: (err) => {
          console.error('Kunne ikke hente betalingshistorik', err);
          this.loadPaymentHistoryFromLocal(); // Fallback
        }
      });
    } else {
      this.loadPaymentHistoryFromLocal();
    }
  }

  private loadPaymentHistoryFromLocal(): void {
    const raw = typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(this.paymentHistoryKey) : null;
    this.paymentHistory = raw ? (JSON.parse(raw) as PaymentHistoryItem[]) : [];
    this.paymentHistory = this.paymentHistory.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  private savePaymentHistory(entry: PaymentHistoryItem): void {
    const current = typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(this.paymentHistoryKey) : null;
    const history = current ? (JSON.parse(current) as PaymentHistoryItem[]) : [];
    history.push(entry);
    if (typeof window !== 'undefined' && window.localStorage) { window.localStorage.setItem(this.paymentHistoryKey, JSON.stringify(history)); }
  }
}
