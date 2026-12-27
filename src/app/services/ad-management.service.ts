import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, map, switchMap, throwError } from 'rxjs';
import { Ad, AdType } from '../models/ad.model';
import { AdService, AdTypeInfo } from './ad.service';
import { FeatureToggleService } from './feature-toggle.service';

export type AdActionType = 'boost' | 'renew' | 'upgrade';
export type PaymentMethod = 'card' | 'mobilepay';

@Injectable({
  providedIn: 'root'
})
export class AdManagementService {
  private adTypesSubject = new BehaviorSubject<AdTypeInfo[]>([]);

  constructor(private adService: AdService, private featureToggleService: FeatureToggleService) {
    this.loadAdTypes();
  }

  private loadAdTypes() {
    this.adService.getAdTypes().subscribe({
      next: (types) => this.adTypesSubject.next(types),
      error: (err) => console.error('Failed to load ad types', err)
    });
  }

  getDaysUntilExpiry(ad: Ad): number | null {
    if (!ad.expiresAt) {
      return null;
    }

    const diff = new Date(ad.expiresAt).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  getExpiryText(ad: Ad): string {
    const days = this.getDaysUntilExpiry(ad);

    if (days === null) {
      return 'Ingen udløbsdato';
    }

    if (days < 0) {
      return `Udløbet for ${Math.abs(days)} dag(e) siden`;
    }

    if (days === 0) {
      return 'Udløber i dag';
    }

    return `Udløber om ${days} dag(e)`;
  }

      getUpgradeTarget(ad: Ad): AdType | null {
    const current = String(ad.adType || '').toLowerCase().trim();
    if (current === 'basic' || current === '0' || current === 'standard') {
      return AdType.Quick;
    }
    if (current === 'quick' || current === '1') {
      return AdType.Premium;
    }
    return null;
  }

  getActionAmount(action: AdActionType, ad: Ad): number {
    const adTypes = this.adTypesSubject.value; // Get latest loaded types

    // Helpler to find price info for a specific type
    const getPriceInfo = (type: AdType) => {
      // Find by enum value (comparing numbers, assuming AdType checks against 'value')
      // AdType enum: Basic=0, Quick=1, Premium=2
      // types from backend have 'value' property matching enum
      return adTypes.find(t => t.value === type);
    };

    if (action === 'boost') {
      return this.featureToggleService.isCampaignActive() ? 0 : 19;
    }

    if (action === 'renew') {
      // Use renewal price from backend configuration
      const info = typeof ad.adType === 'string' 
        ? adTypes.find(t => t.type === ad.adType)
        : getPriceInfo(ad.adType);

      if (info) return info.renewalPrice;
      
      // CRITICAL: No fallback to hardcoded value. Return 0 or handle error if price not found.
      console.warn('Price info not found for ad type:', ad.adType, 'AdTypes loaded:', adTypes.length);
      return 0; 
    }

    const upgradeTarget = this.getUpgradeTarget(ad);
    if (upgradeTarget !== null) {
      const targetInfo = getPriceInfo(upgradeTarget);
      if (targetInfo) {
        return targetInfo.price;
      }
      
      console.warn('Price info not found for upgrade target:', upgradeTarget);
      return 0; // No hardcoded fallback
    }

    return 0;
  }

  executePaidAction(ad: Ad, action: AdActionType, paymentMethod: PaymentMethod): Observable<void> {
    const amount = this.getActionAmount(action, ad);

    return this.adService.processPayment(ad.adId, {
      paymentMethod,
      purpose: action,
      amount
    }).pipe(
      switchMap((paymentResponse) => {
        const payment = paymentResponse.data;

        if (payment.requiresUserAction && payment.checkoutUrl) {
          window.open(payment.checkoutUrl, '_blank', 'noopener');
          return throwError(() => new Error('PAYMENT_ACTION_REQUIRED'));
        }

        if ((payment.status ?? '').toLowerCase() !== 'completed') {
          return throwError(() => new Error('PAYMENT_PENDING'));
        }

        if (!payment.paymentId) {
          return throwError(() => new Error('PAYMENT_REFERENCE_MISSING'));
        }

        if (action === 'boost') {
          return this.adService.boostAd(ad.adId, payment.paymentId);
        }

        if (action === 'renew') {
          return this.adService.renewAd(ad.adId, payment.paymentId);
        }

        const nextType = this.getUpgradeTarget(ad);
        if (nextType === null) {
          return throwError(() => new Error('Ad is already premium'));
        }

        return this.adService.upgradeAd(ad.adId, nextType, payment.paymentId);
      }),
      map(() => undefined)
    );
  }
}
