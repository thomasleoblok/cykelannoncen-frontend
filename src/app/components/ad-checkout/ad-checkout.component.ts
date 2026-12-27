import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SharedModule } from '../../shared.module';
import { Ad } from '../../models/ad.model';
import { AdService } from '../../services/ad.service';
import { NotificationService } from '../../services/notification.service';
import { AdActionType, AdManagementService, PaymentMethod } from '../../services/ad-management.service';

interface PaymentHistoryItem {
  id: string;
  adId: number;
  adTitle: string;
  purpose: 'boost' | 'renew' | 'upgrade';
  paymentMethod: string;
  amount: number;
  createdAt: string;
  status: 'Completed' | 'Failed';
}

@Component({
  selector: 'app-ad-checkout',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './ad-checkout.component.html',
  styleUrl: './ad-checkout.component.scss'
})
export class AdCheckoutComponent implements OnInit {
  loading = true;
  processing = false;
  action: AdActionType | null = null;
  selectedAds: Ad[] = [];
  paymentMethod: PaymentMethod = 'card';

  private readonly paymentHistoryKey = 'paymentHistory';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private adService: AdService,
    private adManagementService: AdManagementService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.loadCheckoutData();
  }

  get actionLabel(): string {
    switch (this.action) {
      case 'boost':
        return 'Boost';
      case 'renew':
        return 'Forny';
      case 'upgrade':
        return 'Opgrader';
      default:
        return 'Checkout';
    }
  }

  get totalAmount(): number {
    if (!this.action) {
      return 0;
    }

    return this.selectedAds.reduce((sum, ad) => sum + this.adManagementService.getActionAmount(this.action!, ad), 0);
  }

  /** True when the whole checkout is free (campaign mode). */
  get isCampaign(): boolean {
    return !this.loading && this.selectedAds.length > 0 && this.totalAmount === 0;
  }

  /** Returns 'GRATIS' for 0-kr amounts, otherwise 'X kr'. */
  formatAmount(amount: number): string {
    return amount === 0 ? 'GRATIS' : `${Math.round(amount).toLocaleString('da-DK')} kr`;
  }

  get canSubmit(): boolean {
    return !!this.action && this.selectedAds.length > 0 && !this.processing;
  }

  amountForAd(ad: Ad): number {
    if (!this.action) {
      return 0;
    }

    return this.adManagementService.getActionAmount(this.action, ad);
  }

  cancel(): void {
    this.router.navigate(['/my-ads']);
  }

  async completeCheckout(): Promise<void> {
    if (!this.action || this.selectedAds.length === 0) {
      this.notificationService.warning('Der er ingen annoncer at behandle.');
      return;
    }

    this.processing = true;
    let successCount = 0;
    let paymentIntegrationDisabled = false;
    let paymentActionRequired = false;
    let paymentPending = false;
    let paymentReferenceMissing = false;

    for (const ad of this.selectedAds) {
      try {
        if (this.action === 'upgrade' && this.adManagementService.getUpgradeTarget(ad) === null) {
          continue;
        }

        const amount = this.adManagementService.getActionAmount(this.action, ad);
        await firstValueFrom(this.adManagementService.executePaidAction(ad, this.action, this.paymentMethod));

        this.savePaymentHistory({
          id: crypto.randomUUID(),
          adId: ad.adId,
          adTitle: `${ad.bike.brand} ${ad.bike.model}`,
          purpose: this.action,
          paymentMethod: this.paymentMethod,
          amount,
          createdAt: new Date().toISOString(),
          status: 'Completed'
        });

        successCount++;
      } catch (error: any) {
        this.savePaymentHistory({
          id: crypto.randomUUID(),
          adId: ad.adId,
          adTitle: `${ad.bike.brand} ${ad.bike.model}`,
          purpose: this.action,
          paymentMethod: this.paymentMethod,
          amount: this.adManagementService.getActionAmount(this.action, ad),
          createdAt: new Date().toISOString(),
          status: 'Failed'
        });

        if (error?.status === 501) {
          paymentIntegrationDisabled = true;
          break;
        }

        if (error?.message === 'PAYMENT_ACTION_REQUIRED') {
          paymentActionRequired = true;
          break;
        }

        if (error?.message === 'PAYMENT_PENDING') {
          paymentPending = true;
          break;
        }

        if (error?.message === 'PAYMENT_REFERENCE_MISSING') {
          paymentReferenceMissing = true;
          break;
        }
      }
    }

    this.processing = false;

    if (paymentIntegrationDisabled) {
      this.notificationService.warning('Betalingsintegration er ikke aktiv i dette miljø.');
      return;
    }

    if (paymentActionRequired) {
      this.notificationService.info('Betaling kræver handling i checkout. Fuldfør betalingen i betalingsvinduet og prøv igen bagefter.');
      return;
    }

    if (paymentPending) {
      this.notificationService.warning('Betaling er oprettet, men afventer bekræftelse.');
      return;
    }

    if (paymentReferenceMissing) {
      this.notificationService.error('Betalingsreference mangler. Prøv igen.');
      return;
    }

    this.notificationService.success(`${successCount} annonce(r) behandlet for ${this.action}.`);
    if (this.selectedAds.length >= 1) {
      setTimeout(() => this.router.navigate(['/payment/success'], { queryParams: { adId: this.selectedAds[0].adId } }), 1500);
    } else {
      this.router.navigate(['/my-ads']);
    }
  }

  private loadCheckoutData(): void {
    const actionParam = this.route.snapshot.queryParamMap.get('action');
    const idsParam = this.route.snapshot.queryParamMap.get('adIds') ?? '';

    if (actionParam !== 'boost' && actionParam !== 'renew' && actionParam !== 'upgrade') {
      this.notificationService.error('Ugyldig checkout handling.');
      this.router.navigate(['/my-ads']);
      return;
    }

    const adIds = idsParam
      .split(',')
      .map(id => Number(id.trim()))
      .filter(id => Number.isInteger(id) && id > 0);

    if (adIds.length === 0) {
      this.notificationService.warning('Vælg mindst én annonce før checkout.');
      this.router.navigate(['/my-ads']);
      return;
    }

    this.action = actionParam;
    const selectedSet = new Set(adIds);

    this.adService.getMyAds().subscribe({
      next: (response) => {
        const myAds = response.success ? response.data : [];
        this.selectedAds = myAds.filter(ad => selectedSet.has(ad.adId));

        if (this.selectedAds.length === 0) {
          this.notificationService.warning('Ingen gyldige annoncer fundet til checkout.');
          this.router.navigate(['/my-ads']);
          return;
        }

        this.loading = false;
      },
      error: () => {
        this.notificationService.error('Kunne ikke hente annoncer til checkout.');
        this.router.navigate(['/my-ads']);
      }
    });
  }

  private savePaymentHistory(entry: PaymentHistoryItem): void {
    const current = localStorage.getItem(this.paymentHistoryKey);
    const history = current ? (JSON.parse(current) as PaymentHistoryItem[]) : [];
    history.push(entry);
    localStorage.setItem(this.paymentHistoryKey, JSON.stringify(history));
  }
}




