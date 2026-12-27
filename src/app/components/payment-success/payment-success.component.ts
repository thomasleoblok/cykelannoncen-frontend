import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from '../../shared.module';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-payment-success',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './payment-success.component.html',
  styleUrl: './payment-success.component.scss'
})
export class PaymentSuccessComponent implements OnInit {
  receipt: any = null;
  adId: number | null = null;
  emailSent: boolean = false;

  constructor(private route: ActivatedRoute, private router: Router, private http: HttpClient) {}

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['adId']) {
        this.adId = +params['adId'];
        this.fetchReceipt();
      }
    });
  }

  fetchReceipt(retryCount = 0) {
    if (!this.adId) return;
    this.http.get(environment.apiBaseUrl.replace(/\/$/, '') + '/api/v1/Ads/' + this.adId + '/receipt').subscribe({
      next: (res: any) => {
        this.receipt = res.data;
        this.savePaymentHistory(res.data);
        this.sendReceiptEmail();
      },
      error: (err: any) => {
        console.error('Could not fetch receipt', err);
        if (retryCount < 3) {
          setTimeout(() => this.fetchReceipt(retryCount + 1), 2000);
        }
      }
    });
  }

  private savePaymentHistory(receiptInfo: any): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      const authDataStr = window.localStorage.getItem('auth_data');
      if (!authDataStr) return;
      try {
        const authData = JSON.parse(authDataStr);
        if (!authData || !authData.id) return;
        const paymentHistoryKey = `paymentHistory_${authData.id}`;
        const current = window.localStorage.getItem(paymentHistoryKey);
        const history = current ? JSON.parse(current) : [];
        if (history.find((h: any) => h.id === receiptInfo.idempotencyKey)) return;
        history.push({
          id: receiptInfo.idempotencyKey || crypto.randomUUID(),
          adId: this.adId,
          adTitle: `${receiptInfo.bikeBrand} ${receiptInfo.bikeModel}`,
          purpose: 'oprettelse',
          paymentMethod: receiptInfo.paymentMethod || 'system',
          amount: receiptInfo.amountPaid,
          createdAt: receiptInfo.paymentDate || new Date().toISOString(),
          status: 'Completed'
        });
        window.localStorage.setItem(paymentHistoryKey, JSON.stringify(history));
      } catch (e) {
        console.error('Kunne ikke gemme betalingshistorik', e);
      }
    }
  }

  sendReceiptEmail() {
    if (!this.adId) return;
    this.http.post(environment.apiBaseUrl.replace(/\/$/, '') + '/api/v1/Ads/' + this.adId + '/receipt/send', {}).subscribe({
      next: () => this.emailSent = true,
      error: (err: any) => console.error('Could not send email', err)
    });
  }

  goToMyAds(): void { this.router.navigate(['/my-ads']); }
  goToHome(): void { this.router.navigate(['/']); }
}
