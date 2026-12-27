import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SharedModule } from '../../shared.module';

@Component({
  selector: 'app-payment-cancel',
  standalone: true,
  imports: [CommonModule, SharedModule],
  templateUrl: './payment-cancel.component.html',
  styleUrl: './payment-cancel.component.scss'
})
export class PaymentCancelComponent {
  constructor(private router: Router) {}

  goToCheckout(): void {
    this.router.navigate(['/ad-checkout']);
  }

  goToMyAds(): void {
    this.router.navigate(['/my-ads']);
  }
}
