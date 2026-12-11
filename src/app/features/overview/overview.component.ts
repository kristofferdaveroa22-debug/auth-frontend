
import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService, User } from '../../core/services/auth.service';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.css'
})
export class OverviewComponent {

  private authService = inject(AuthService);
  private router = inject(Router);

  user = this.authService.currentUser;
  token = this.authService.currentToken;

  verifiedUser = signal<User | null>(null);
  isVerifying = signal(false);
  sessionMessage = signal('');
  sessionError = signal('');

  displayUser = computed(
    () => this.verifiedUser() ?? this.user()
  );

  // OPEN TASKS PAGE
  openTasks(): void {
    this.router.navigate(['/dashboard']);
  }

  // OPEN USER MANAGEMENT PAGE
  openUserManagement(): void {
    this.router.navigate(['/admin/users']);
  }

  // LOGOUT
  logout(): void {
    this.authService.logout();
  }

  // VERIFY USER SESSION
  verifySession(): void {
    this.isVerifying.set(true);
    this.sessionMessage.set('');
    this.sessionError.set('');

    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.verifiedUser.set(user);
        this.isVerifying.set(false);
        this.sessionMessage.set('Session verified successfully!');
      },
      error: (error) => {
        this.isVerifying.set(false);
        this.sessionError.set(
          error.error?.error?.message || 'Session verification failed.'
        );
      }
    });
  }
}
