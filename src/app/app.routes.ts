
import { Routes, CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { adminGuard } from './core/guards/admin.guard';
import { AuthService } from './core/services/auth.service';
import('./features/admin/tasks/admin-tasks')

const homeGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return router.createUrlTree(['/overview']);
  }

  return router.createUrlTree(['/auth/login']);
};

export const routes: Routes = [

  // AUTHENTICATION ROUTES
  {
    path: 'auth',
    canActivate: [guestGuard],
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login.component')
            .then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register.component')
            .then(m => m.RegisterComponent)
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('./features/auth/forgot-password/forgot-password.component')
            .then(m => m.ForgotPasswordComponent)
      }
    ]
  },

  // RESET PASSWORD
  {
    path: 'reset-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component')
        .then(m => m.ResetPasswordComponent)
  },

  // VERIFY EMAIL
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./features/auth/verify-email/verify-email.component')
        .then(m => m.VerifyEmailComponent)
  },

  // ADMIN ROUTES
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/dashboard/admin-dashboard/admin-dashboard')
            .then(m => m.AdminDashboard)
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/users/admin-users/admin-users')
            .then(m => m.AdminUsers)
      },
      {
        path: 'tasks',
        loadComponent: () =>
          import('./features/admin/tasks/admin-tasks')
            .then(m => m.AdminTasks)
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  },

  // OVERVIEW
  {
    path: 'overview',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/overview/overview.component')
        .then(m => m.OverviewComponent)
  },

  // TASK DASHBOARD
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component')
        .then(m => m.DashboardComponent)
  },

  // DEFAULT HOMEPAGE
  {
    path: '',
    canActivate: [homeGuard],
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/overview/overview.component')
        .then(m => m.OverviewComponent)
  },

  // UNKNOWN ROUTES
  {
    path: '**',
    canActivate: [homeGuard],
    loadComponent: () =>
      import('./features/overview/overview.component')
        .then(m => m.OverviewComponent)
  }

];
