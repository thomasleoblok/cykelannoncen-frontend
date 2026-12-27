// src/app/user-create/user-create.component.ts

import { FormGroup, Validators } from '@angular/forms';
import { ChangeDetectionStrategy, Component, signal, OnInit } from '@angular/core';
import { SharedModule } from '../../shared.module';
import { FormControl } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserCreateRequest } from '../../models/auth.model';

@Component({ 
  selector: 'app-user-create',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './user-create.component.html',
  styleUrl: './user-create.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserCreateComponent implements OnInit {
  userForm = new FormGroup({
    firstName: new FormControl('', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]),
    lastName: new FormControl('', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(8), Validators.maxLength(32)]),
    confirmPassword: new FormControl('', [Validators.required]),
    phoneNumber: new FormControl('', [Validators.required, Validators.pattern('^[0-9]{8,}$')]),
    city: new FormControl('', [Validators.required, Validators.minLength(2)])
  });

  isLoading = false;
  hide = signal(true);
  hideConfirm = signal(true);

  constructor(
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
  }

  clickEvent(event: MouseEvent) {
    this.hide.set(!this.hide());
    event.stopPropagation();
  }

  clickConfirmEvent(event: MouseEvent) {
    this.hideConfirm.set(!this.hideConfirm());
    event.stopPropagation();
  }

  onSubmit(): void {
    
    
    
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.showError('Udfyld venligst alle påkrævede felter korrekt');
      return;
    }

    // Check if passwords match
    if (this.userForm.value.password !== this.userForm.value.confirmPassword) {
      this.showError('Adgangskoderne stemmer ikke overens');
      return;
    }

    this.clearServerValidationErrors();
    this.isLoading = true;

    const request: UserCreateRequest = {
      firstName: this.userForm.value.firstName!,
      lastName: this.userForm.value.lastName!,
      email: this.userForm.value.email!,
      password: this.userForm.value.password!,
      city: this.userForm.value.city!,
      phoneNumber: this.userForm.value.phoneNumber!
    };

    

    this.authService.register(request).subscribe({
      next: (response) => {
        
        this.showSuccess('Konto oprettet! Velkommen!');
        // Redirect to home if on standalone signup page, otherwise stay on current page
        if (this.router.url.includes('/signup-login') || this.router.url.includes('/login')) {
          this.router.navigate(['/']);
        }
        // AuthService will notify subscribers for embedded usage
      },
      error: (error) => {
        console.error('UserCreateComponent - Registration failed:', error);
        console.error('UserCreateComponent - Error status:', error.status);
        console.error('UserCreateComponent - Error body:', error.error);
        this.isLoading = false;

        this.showError(this.getRegistrationErrorMessage(error));
      },
      complete: () => {
        this.isLoading = false;
      }
    });
  }

  private clearServerValidationErrors(): void {
    this.clearControlError('email', 'alreadyRegistered');
  }

  private clearControlError(controlName: 'email', errorKey: string): void {
    const control = this.userForm.controls[controlName];
    if (!control.errors || !control.errors[errorKey]) {
      return;
    }

    const nextErrors = { ...control.errors };
    delete nextErrors[errorKey];
    control.setErrors(Object.keys(nextErrors).length > 0 ? nextErrors : null);
  }

  private getRegistrationErrorMessage(error: any): string {
    const messages = this.extractErrorMessages(error).map(message => message.trim()).filter(Boolean);
    const combined = messages.join(' | ').toLowerCase();

    if (combined.includes('email is already registered') || combined.includes('email already') || combined.includes('mail already') || combined.includes('email allerede')) {
      const emailControl = this.userForm.controls.email;
      emailControl.setErrors({ ...(emailControl.errors ?? {}), alreadyRegistered: true });
      emailControl.markAsTouched();
      return 'Denne email er allerede i brug. Prøv at logge ind eller brug en anden email.';
    }

    if (messages.length > 0) {
      return messages[0];
    }

    return 'Der opstod en fejl ved oprettelse af konto';
  }

  private extractErrorMessages(error: any): string[] {
    const payload = error?.error;
    const extracted: string[] = [];

    if (Array.isArray(payload?.errors)) {
      extracted.push(...payload.errors.map((entry: unknown) => String(entry)));
    }

    if (payload?.errors && typeof payload.errors === 'object' && !Array.isArray(payload.errors)) {
      for (const value of Object.values(payload.errors)) {
        if (Array.isArray(value)) {
          extracted.push(...value.map((entry: unknown) => String(entry)));
        } else if (value != null) {
          extracted.push(String(value));
        }
      }
    }

    if (typeof payload?.message === 'string' && payload.message.trim().length > 0) {
      extracted.push(payload.message);
    }

    if (typeof error?.message === 'string' && error.message.trim().length > 0) {
      extracted.push(error.message);
    }

    return extracted;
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

