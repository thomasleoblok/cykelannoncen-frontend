
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    MatCardModule, 
    MatFormFieldModule, 
    MatInputModule, 
    MatButtonModule, 
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.scss']
})
export class VerifyEmailComponent implements OnInit {
  isVerifying = true;
  isSuccess = false;
  message = 'Verificerer din email...';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    
    if (!token) {
      this.isVerifying = false;
      this.isSuccess = false;
      this.message = 'Der mangler en token i linket. Tjek venligst linket i din email igen.';
      return;
    }

    this.verifyEmail(token);
  }

  verifyEmail(token: string): void {
    this.authService.verifyEmail(token).subscribe({
      next: (response) => {
        this.isVerifying = false;
        if (response.success) {
          this.isSuccess = true;
          this.message = 'Din email er nu verificeret! Du kan nu logge ind og bruge alle funktioner på Cykelannoncen.';
          this.notificationService.success('Email verificeret succesfuldt');
        } else {
          this.isSuccess = false;
          this.message = response.message || 'Verificering fejlede. Linket kan være udløbet.';
          this.notificationService.error(this.message);
        }
      },
      error: (error) => {
        console.error('Email verification error:', error);
        this.isVerifying = false;
        this.isSuccess = false;
        this.message = error.error?.message || 'Der opstod en fejl under verificeringen. Prøv igen senere.';
        this.notificationService.error(this.message);
      }
    });
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
