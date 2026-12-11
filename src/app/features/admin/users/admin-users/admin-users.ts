
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../../core/services/auth.service';
import { AdminDashboardRefreshService } from '../../admin-dashboard-refresh.service';

interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  isActive: boolean;
  isVerified: boolean;
  age?: number | null;
  createdAt: string;
  updatedAt?: string;
}

interface UsersResponse {
  success: boolean;
  data: AdminUser[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

interface UserUpdateResponse {
  success: boolean;
  data: AdminUser;
  message?: string;
}

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.css'
})
export class AdminUsers implements OnInit {

  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private dashboardRefresh = inject(AdminDashboardRefreshService);

  // USER DATA
  users = signal<AdminUser[]>([]);
  loading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  totalUsers = signal(0);

  // SEARCH
  searchTerm = signal('');

  // FILTERS
  selectedRole = signal<'ALL' | 'ADMIN' | 'USER'>('ALL');
  selectedStatus = signal<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');

  // CURRENT USER
  currentUser = computed(() => this.authService.currentUser());

  // FILTERED USERS
  filteredUsers = computed(() => {
    const search = this.searchTerm().toLowerCase().trim();
    const role = this.selectedRole();
    const status = this.selectedStatus();

    return this.users().filter(user => {

      const matchesSearch =
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search);

      const matchesRole =
        role === 'ALL' || user.role === role;

      const matchesStatus =
        status === 'ALL' ||
        (status === 'ACTIVE' && user.isActive) ||
        (status === 'DISABLED' && !user.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  });

  // STATISTICS
  adminCount = computed(
    () => this.users().filter(user => user.role === 'ADMIN').length
  );

  regularUserCount = computed(
    () => this.users().filter(user => user.role === 'USER').length
  );

  disabledCount = computed(
    () => this.users().filter(user => !user.isActive).length
  );

  // USER DETAILS
  selectedUser = signal<AdminUser | null>(null);

  // EDIT USER
  editingUser = signal<AdminUser | null>(null);
  editName = signal('');
  editEmail = signal('');
  editAge = signal<number | null>(null);
  editRole = signal<'ADMIN' | 'USER'>('USER');
  savingEdit = signal(false);

  // ACCOUNT STATUS
  updatingUserId = signal<number | null>(null);

  // DELETE USER
  deletingUserId = signal<number | null>(null);

  // CREATE USER
  showCreateForm = signal(false);
  creatingUser = signal(false);
  newName = signal('');
  newEmail = signal('');
  newPassword = signal('');
  newAge = signal<number | null>(null);
  newRole = signal<'ADMIN' | 'USER'>('USER');

  ngOnInit(): void {
    this.loadUsers();
  }

  // LOGOUT
  logout(): void {
    this.authService.logout();
  }

  // CHECK CURRENT USER
  isCurrentUser(user: AdminUser): boolean {
    return this.currentUser()?.id === user.id;
  }

  // LOAD USERS
  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.http.get<UsersResponse>(
      `${environment.apiUrl}/users`
    ).subscribe({
      next: response => {
        this.users.set(response.data);
        this.totalUsers.set(response.meta.total);
        this.loading.set(false);
      },
      error: error => {
        console.error('Users API error:', error);

        this.errorMessage.set(
          error.error?.error?.message ||
          error.error?.message ||
          'Failed to load users.'
        );

        this.loading.set(false);
      }
    });
  }

  // =====================================
  // CREATE USER
  // =====================================

  openCreateUser(): void {
    this.newName.set('');
    this.newEmail.set('');
    this.newPassword.set('');
    this.newAge.set(null);
    this.newRole.set('USER');

    this.errorMessage.set('');
    this.successMessage.set('');

    this.showCreateForm.set(true);
  }

  closeCreateUser(): void {
    if (this.creatingUser()) return;

    this.showCreateForm.set(false);
    this.errorMessage.set('');

    this.newName.set('');
    this.newEmail.set('');
    this.newPassword.set('');
    this.newAge.set(null);
    this.newRole.set('USER');
  }

  createUser(): void {
    if (this.creatingUser()) return;

    const name = this.newName().trim();
    const email = this.newEmail().trim();
    const password = this.newPassword();
    const age = this.newAge();
    const role = this.newRole();

    // VALIDATE NAME
    if (name.length < 2 || name.length > 100) {
      this.errorMessage.set(
        'Name must be between 2 and 100 characters.'
      );
      return;
    }

    // VALIDATE EMAIL
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorMessage.set('Please enter a valid email address.');
      return;
    }

    // VALIDATE PASSWORD
    if (
      password.length < 8 ||
      password.length > 50 ||
      !/[A-Za-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      this.errorMessage.set(
        'Password must be 8–50 characters and contain at least one letter and one number.'
      );
      return;
    }

    // VALIDATE AGE
    if (
      age !== null &&
      (!Number.isInteger(age) || age < 13 || age > 120)
    ) {
      this.errorMessage.set('Age must be between 13 and 120.');
      return;
    }

    // CREATE USER DATA INCLUDING ROLE
    const userData = {
      name,
      email,
      password,
      role,
      ...(age !== null ? { age } : {})
    };

    this.creatingUser.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.http.post<UserUpdateResponse>(
      `${environment.apiUrl}/users`,
      userData
    ).subscribe({
      next: response => {
        this.creatingUser.set(false);
        this.showCreateForm.set(false);

        this.newName.set('');
        this.newEmail.set('');
        this.newPassword.set('');
        this.newAge.set(null);
        this.newRole.set('USER');

        this.successMessage.set(
          response.message || 'User created successfully.'
        );

        this.loadUsers();
        this.dashboardRefresh.notifyUserChange();
      },

      error: error => {
        console.error('Create user error:', error);

        this.errorMessage.set(
          error.error?.error?.message ||
          error.error?.message ||
          'Failed to create user.'
        );

        this.creatingUser.set(false);
      }
    });
  }

  // =====================================
  // ACTIVATE / DEACTIVATE USER
  // =====================================

  toggleUserStatus(user: AdminUser): void {
    if (this.isCurrentUser(user) && user.isActive) {
      this.errorMessage.set(
        'You cannot deactivate your own Admin account.'
      );
      this.successMessage.set('');
      return;
    }

    if (
      this.updatingUserId() !== null ||
      this.deletingUserId() !== null
    ) {
      return;
    }

    const newStatus = !user.isActive;
    const action = newStatus ? 'activate' : 'deactivate';

    if (!window.confirm(
      `Are you sure you want to ${action} ${user.name}'s account?`
    )) return;

    this.errorMessage.set('');
    this.successMessage.set('');
    this.updatingUserId.set(user.id);

    this.http.put<UserUpdateResponse>(
      `${environment.apiUrl}/users/${user.id}`,
      { isActive: newStatus }
    ).subscribe({
      next: response => {
        const updatedUser = response.data;

        this.users.update(list =>
          list.map(item =>
            item.id === updatedUser.id ? updatedUser : item
          )
        );

        if (this.selectedUser()?.id === updatedUser.id) {
          this.selectedUser.set(updatedUser);
        }

        this.dashboardRefresh.notifyUserChange();

        this.successMessage.set(
          `${updatedUser.name}'s account has been ${newStatus ? 'activated' : 'deactivated'} successfully.`
        );

        this.updatingUserId.set(null);
      },

      error: error => {
        console.error('Account status update error:', error);

        this.errorMessage.set(
          error.error?.error?.message ||
          error.error?.message ||
          'Failed to update account status.'
        );

        this.updatingUserId.set(null);
      }
    });
  }

  // =====================================
  // EDIT USER
  // =====================================

  openEditUser(user: AdminUser): void {
    this.editingUser.set(user);

    this.editName.set(user.name);
    this.editEmail.set(user.email);
    this.editAge.set(user.age ?? null);
    this.editRole.set(user.role);

    this.errorMessage.set('');
    this.successMessage.set('');
  }

  closeEditUser(): void {
    if (this.savingEdit()) return;

    this.editingUser.set(null);
  }

  saveUserChanges(): void {
    const user = this.editingUser();

    if (!user || this.savingEdit()) return;

    const name = this.editName().trim();
    const email = this.editEmail().trim();
    const age = this.editAge();
    const role = this.editRole();

    // PREVENT SELF DEMOTION
    if (this.isCurrentUser(user) && role !== 'ADMIN') {
      this.errorMessage.set(
        'You cannot remove your own Administrator role.'
      );
      return;
    }

    // VALIDATE NAME
    if (name.length < 2 || name.length > 100) {
      this.errorMessage.set(
        'Name must be between 2 and 100 characters.'
      );
      return;
    }

    // VALIDATE EMAIL
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.errorMessage.set('Please enter a valid email address.');
      return;
    }

    // VALIDATE AGE
    if (
      age !== null &&
      (!Number.isInteger(age) || age < 13 || age > 120)
    ) {
      this.errorMessage.set('Age must be between 13 and 120.');
      return;
    }

    // UPDATE DATA INCLUDING ROLE
    const updateData = {
      name,
      email,
      age,
      role
    };

    this.savingEdit.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.http.put<UserUpdateResponse>(
      `${environment.apiUrl}/users/${user.id}`,
      updateData
    ).subscribe({
      next: response => {
        const updatedUser = response.data;

        this.users.update(list =>
          list.map(item =>
            item.id === updatedUser.id ? updatedUser : item
          )
        );

        if (this.selectedUser()?.id === updatedUser.id) {
          this.selectedUser.set(updatedUser);
        }

        this.dashboardRefresh.notifyUserChange();

        this.editingUser.set(null);
        this.savingEdit.set(false);

        this.successMessage.set(
          `${updatedUser.name}'s information and role were updated successfully.`
        );
      },

      error: error => {
        console.error('Update user error:', error);

        this.errorMessage.set(
          error.error?.error?.message ||
          error.error?.message ||
          'Failed to update user information or role.'
        );

        this.savingEdit.set(false);
      }
    });
  }

  // =====================================
  // DELETE USER
  // =====================================

  deleteUser(user: AdminUser): void {
    if (this.isCurrentUser(user)) {
      this.errorMessage.set(
        'You cannot delete your own Admin account.'
      );
      this.successMessage.set('');
      return;
    }

    if (
      this.deletingUserId() !== null ||
      this.updatingUserId() !== null
    ) {
      return;
    }

    if (!window.confirm(
      `Are you sure you want to permanently delete ${user.name}? This action cannot be undone.`
    )) return;

    this.errorMessage.set('');
    this.successMessage.set('');
    this.deletingUserId.set(user.id);

    this.http.delete<void>(
      `${environment.apiUrl}/users/${user.id}`
    ).subscribe({
      next: () => {
        this.users.update(list =>
          list.filter(item => item.id !== user.id)
        );

        this.totalUsers.update(total =>
          Math.max(0, total - 1)
        );

        if (this.selectedUser()?.id === user.id) {
          this.selectedUser.set(null);
        }

        if (this.editingUser()?.id === user.id) {
          this.editingUser.set(null);
        }

        this.dashboardRefresh.notifyUserChange();

        this.successMessage.set(
          `${user.name} was successfully deleted.`
        );

        this.deletingUserId.set(null);
      },

      error: error => {
        console.error('Delete user error:', error);

        this.errorMessage.set(
          error.error?.error?.message ||
          error.error?.message ||
          'Failed to delete user. Please try again.'
        );

        this.deletingUserId.set(null);
      }
    });
  }

  // =====================================
  // USER DETAILS
  // =====================================

  viewUser(user: AdminUser): void {
    this.selectedUser.set(user);
  }

  closeUserDetails(): void {
    this.selectedUser.set(null);
  }
}
