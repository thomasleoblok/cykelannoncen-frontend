import { Component, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { SharedModule } from '../../shared.module';
import { AuthService } from '../../services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-user-login',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './user-login.component.html',
  styleUrl: './user-login.component.scss'
})
export class UserLoginComponent {
  userForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
  });

  isLoading = false;
  hide = signal(true);
  showForgotPassword = false;
  forgotEmail = new FormControl('', [Validators.required, Validators.email]);

  constructor(
    private router: Router, 
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) { }

  login(): void {
    if (this.userForm.invalid) {
      this.showError('Udfyld venligst alle felter korrekt');
      return;
    }

    
    localStorage.removeItem('token');
    localStorage.removeItem('loggedInUser');

    this.isLoading = true;
    const email = this.userForm.value.email ?? '';
    const password = this.userForm.value.password ?? '';

    

    this.authService.login(email, password).subscribe({
      next: (response) => {
        
        this.showSuccess('Login succesfuld!');
        // Redirect to home if on standalone login page, otherwise stay on current page
        if (this.router.url.includes('/signup-login') || this.router.url.includes('/login')) {
          this.router.navigate(['/']);
        }
        // AuthService will notify subscribers for embedded usage
      },
      error: (error) => {
        console.error('UserLoginComponent - Login failed:', error);
        this.isLoading = false;
        // Ensure localStorage is cleared on error (should already be done in AuthService)
        localStorage.removeItem('token');
        localStorage.removeItem('loggedInUser');
        this.authService.logout(); // Broadcast null to all subscribers
        const errorMessage = error.error?.message || error.error?.errors?.[0] || 'Forkert email eller adgangskode';
        this.showError(errorMessage);
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }

  clickEvent(event: MouseEvent) {
    this.hide.set(!this.hide());
    event.stopPropagation();
  }

  toggleForgotPassword() {
    this.showForgotPassword = !this.showForgotPassword;
  }

  submitForgotPassword() {
    if (this.forgotEmail.valid && this.forgotEmail.value) {
      this.authService.forgotPassword(this.forgotEmail.value).subscribe({
        next: () => {
          this.showSuccess('E-mail afsendt hvis brugeren findes');
          this.showForgotPassword = false;
          this.forgotEmail.reset();
        },
        error: () => {
          this.showSuccess('E-mail afsendt hvis brugeren findes');
          this.showForgotPassword = false;
          this.forgotEmail.reset();
        }
      });
    }
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Luk', {
      duration: 5000,
      panelClass: ['error-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'Luk', {
      duration: 3000,
      panelClass: ['success-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }
}

