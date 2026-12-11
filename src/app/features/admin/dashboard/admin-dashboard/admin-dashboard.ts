
import { Component, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { AdminDashboardRefreshService } from '../../admin-dashboard-refresh.service';
import { AuthService } from '../../../../core/services/auth.service';

interface DashboardStatistics {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  adminUsers: number;
  regularUsers: number;
}

interface StatisticsResponse {
  success: boolean;
  message: string;
  data: DashboardStatistics;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard {

  private http = inject(HttpClient);
  private refreshService = inject(AdminDashboardRefreshService);
  private authService = inject(AuthService);

  statistics = signal<DashboardStatistics>({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    verifiedUsers: 0,
    unverifiedUsers: 0,
    adminUsers: 0,
    regularUsers: 0,
  });

  isLoading = signal(true);
  errorMessage = signal('');

  constructor() {
    effect(() => {
      this.refreshService.refreshVersion();
      this.loadStatistics();
    });
  }

  logout(): void {
    this.authService.logout();
  }

  loadStatistics(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.http.get<StatisticsResponse>(
      `${environment.apiUrl}/users/stats`
    ).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.statistics.set(response.data);
        }

        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Failed to load dashboard statistics:', error);

        this.errorMessage.set(
          error.error?.message ||
          'Unable to load dashboard statistics.'
        );

        this.isLoading.set(false);
      }
    });
  }
}
