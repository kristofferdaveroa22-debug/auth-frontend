
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators
} from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {

  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  isLoading = this.authService.isLoading;
  error = this.authService.error;

  isResending = false;
  resendMessage = '';
  resendError = '';

  ngOnInit(): void {}

  get needsEmailVerification(): boolean {
    return (this.error() || '').toLowerCase().includes('verify');
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.resendMessage = '';
    this.resendError = '';

    const { email, password } = this.loginForm.value;

    this.authService.login({
      email: email ?? '',
      password: password ?? ''
    }).subscribe({
      next: (response) => {
        console.log('Logged in user:', response.user);
        console.log('User role:', response.user.role);

        this.router.navigateByUrl('/dashboard');
      },
      error: (error) => {
        console.error('Login failed:', error);
      }
    });
  }

  resendVerificationEmail(): void {
    const email = this.loginForm.get('email')?.value?.trim();

    if (!email || this.f.email.invalid) {
      this.f.email.markAsTouched();
      return;
    }

    this.isResending = true;
    this.resendMessage = '';
    this.resendError = '';

    this.authService.resendVerificationEmail(email).subscribe({
      next: (response) => {
        this.resendMessage = response.message;
        this.isResending = false;
      },
      error: (error) => {
        this.resendError =
          error.error?.error?.message ||
          error.error?.message ||
          'Unable to resend verification email.';

        this.isResending = false;
      }
    });
  }

  get f() {
    return this.loginForm.controls;
  }
}
