
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TaskService, Task } from '../../../core/services/task.service';

@Component({
  selector: 'app-admin-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin-tasks.html',
  styleUrl: './admin-tasks.css'
})
export class AdminTasks implements OnInit {

  tasks: Task[] = [];

  loading = false;
  errorMessage = '';
  successMessage = '';

  searchText = '';

  // DEFAULT FILTERS
  activeFilter = '';
  selectedPriority = 'All Priorities';
  selectedUser = 'All Users';
  selectedState = 'All States';

  constructor(private taskService: TaskService) {}

  ngOnInit(): void {
    this.resetFilters();
    this.loadTasks();
  }

  // RESET FILTERS
  resetFilters(): void {
    this.activeFilter = '';
    this.selectedPriority = 'All Priorities';
    this.selectedUser = 'All Users';
    this.selectedState = 'All States';
    this.searchText = '';
  }

  // LOAD ALL TASKS
  loadTasks(): void {
    this.loading = true;
    this.errorMessage = '';

    this.taskService.getTasks().subscribe({
      next: (tasks: Task[]) => {
        this.tasks = [...tasks];
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Failed to load tasks:', error);
        this.errorMessage = 'Failed to load tasks.';
        this.loading = false;
      }
    });
  }

  // TASK COUNTS
  get totalTasks(): number {
    return this.tasks.length;
  }

  get pendingTasks(): number {
    return this.tasks.filter(task => task.status === 'Pending').length;
  }

  get doneTasks(): number {
    return this.tasks.filter(task => task.status === 'Done').length;
  }

  get disabledTasks(): number {
    return this.tasks.filter(task => task.disabled).length;
  }

  // UNIQUE USERS
  get users(): string[] {
    return [
      ...new Set(
        this.tasks
          .map(task => task.user?.name)
          .filter((name): name is string => !!name)
      )
    ];
  }

  // FILTER TASKS
  get filteredTasks(): Task[] {
    const search = this.searchText.toLowerCase().trim();

    return this.tasks.filter(task => {

      const matchesSearch =
        task.title.toLowerCase().includes(search) ||
        (task.description || '').toLowerCase().includes(search) ||
        (task.user?.name || '').toLowerCase().includes(search) ||
        (task.user?.email || '').toLowerCase().includes(search);

      const matchesStatus =
        !this.activeFilter ||
        this.activeFilter === 'All' ||
        task.status === this.activeFilter;

      const matchesPriority =
        this.selectedPriority === 'All Priorities' ||
        task.priority === this.selectedPriority;

      const matchesUser =
        this.selectedUser === 'All Users' ||
        task.user?.name === this.selectedUser;

      const matchesState =
        this.selectedState === 'All States' ||
        (this.selectedState === 'Active Only' && !task.disabled) ||
        (this.selectedState === 'Disabled Only' && task.disabled);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesUser &&
        matchesState
      );
    });
  }

  // CHANGE STATUS
  changeStatus(task: Task): void {
    const newStatus =
      task.status === 'Pending' ? 'Done' : 'Pending';

    this.taskService.updateTask(task.id, {
      status: newStatus
    }).subscribe({
      next: (updated: Task) => {
        this.tasks = this.tasks.map(item =>
          item.id === updated.id ? updated : item
        );

        this.showSuccess('Task status updated successfully!');
      },
      error: (error: any) => {
        console.error(error);
        this.errorMessage = 'Failed to update task status.';
      }
    });
  }

  // ENABLE / DISABLE
  toggleDisabled(task: Task): void {
    this.taskService.updateTask(task.id, {
      disabled: !task.disabled
    }).subscribe({
      next: (updated: Task) => {
        this.tasks = this.tasks.map(item =>
          item.id === updated.id ? updated : item
        );

        this.showSuccess(
          updated.disabled
            ? 'Task disabled successfully!'
            : 'Task enabled successfully!'
        );
      },
      error: (error: any) => {
        console.error(error);
        this.errorMessage = 'Failed to update task.';
      }
    });
  }

  // DELETE TASK
  deleteTask(task: Task): void {
    if (!confirm(`Delete "${task.title}" permanently?`)) {
      return;
    }

    this.taskService.deleteTask(task.id).subscribe({
      next: () => {
        this.tasks = this.tasks.filter(
          item => item.id !== task.id
        );

        this.showSuccess('Task deleted successfully!');
      },
      error: (error: any) => {
        console.error(error);
        this.errorMessage = 'Failed to delete task.';
      }
    });
  }

  // SUCCESS MESSAGE
  private showSuccess(message: string): void {
    this.successMessage = message;
    this.errorMessage = '';
  }
}
