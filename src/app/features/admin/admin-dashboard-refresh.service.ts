
import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AdminDashboardRefreshService {
  private refreshCounter = signal(0);

  refreshVersion = this.refreshCounter.asReadonly();

  notifyUserChange(): void {
    this.refreshCounter.update(value => value + 1);
  }
}
