
import { CommonModule } from '@angular/common';
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TaskService, Task } from '../../core/services/task.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {

  userName = 'User';
  userRole = 'USER';
  currentUserKey = '';
  currentUserId: number | null = null;

  tasks: Task[] = [];

  searchText = '';
  activeFilter: 'All' | 'Pending' | 'Done' | 'Disabled' = 'All';
  selectedPriority = 'All Priorities';

  showTaskForm = false;
  editingTaskId: number | null = null;

  showSummary = false;
  summaryText = '';
  currentSummaryTime = '';

  successMessage = '';
  errorMessage = '';

  newTask: Task = this.emptyTask();

  constructor(
    private authService: AuthService,
    private taskService: TaskService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadUser();

    this.activeFilter = 'All';
    this.selectedPriority = 'All Priorities';

    this.newTask = this.emptyTask();
    this.loadTasks();
  }

  emptyTask(): Task {
    return {
      id: 0,
      title: '',
      description: '',
      priority: 'Medium',
      dueDate: '',
      assignedTo: '',
      status: 'Pending',
      disabled: false,
      userId: this.currentUserId ?? undefined,
      ownerId: this.currentUserKey
    };
  }

  // LOAD USER INFORMATION
  loadUser(): void {
    const storedUser = localStorage.getItem('current_user');

    if (!storedUser) {
      this.currentUserKey = '';
      this.currentUserId = null;
      this.userName = 'User';
      this.userRole = 'USER';
      return;
    }

    try {
      const user = JSON.parse(storedUser);

      this.userName =
        user.name || user.fullName || user.email || 'User';

      this.userRole = String(user.role || 'USER').toUpperCase();

      const identifier = user.id ?? user.email;

      this.currentUserKey = identifier
        ? String(identifier).trim().toLowerCase()
        : '';

      this.currentUserId =
        user.id != null && Number.isFinite(Number(user.id))
          ? Number(user.id)
          : null;

    } catch {
      this.currentUserKey = '';
      this.currentUserId = null;
      this.userName = 'User';
      this.userRole = 'USER';
    }
  }

  // CHECK ADMIN
  get isAdmin(): boolean {
    return this.userRole === 'ADMIN';
  }

  // CHECK TASK OWNERSHIP
  ownsTask(task: Task): boolean {
    if (this.isAdmin) {
      return true;
    }

    const taskOwnerId =
      (task as any).userId ??
      (task as any).ownerId ??
      (task as any).user?.id;

    if (taskOwnerId == null || this.currentUserId === null) {
      return false;
    }

    return Number(taskOwnerId) === this.currentUserId;
  }

  // LOAD TASKS
  loadTasks(): void {
    this.taskService.getTasks().subscribe({
      next: (tasks: Task[]) => {
        this.tasks = [...tasks];

        this.activeFilter = 'All';
        this.selectedPriority = 'All Priorities';

        this.errorMessage = '';

        console.log('Logged-in role:', this.userRole);
        console.log('Current user ID:', this.currentUserId);
        console.log('Tasks received:', this.tasks);
        console.log('Task count:', this.tasks.length);

        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Failed to load tasks:', error);

        this.errorMessage = 'Failed to load tasks. Please try again.';

        this.cdr.detectChanges();
      }
    });
  }

  // TASK COUNTS
  get totalTasks(): number {
    return this.filteredOwnedTasks.filter(task => !task.disabled).length;
  }

  get pendingTasks(): number {
    return this.filteredOwnedTasks.filter(
      task => !task.disabled && task.status === 'Pending'
    ).length;
  }

  get doneTasks(): number {
    return this.filteredOwnedTasks.filter(
      task => !task.disabled && task.status === 'Done'
    ).length;
  }

  get disabledTasks(): number {
    return this.filteredOwnedTasks.filter(task => task.disabled).length;
  }

  // ROLE-BASED TASK VISIBILITY
  get filteredOwnedTasks(): Task[] {
    return this.isAdmin
      ? this.tasks
      : this.tasks.filter(task => this.ownsTask(task));
  }

  // FILTER TASKS
  get filteredTasks(): Task[] {
    const search = (this.searchText || '').trim().toLowerCase();

    return this.filteredOwnedTasks.filter(task => {
      const title = (task.title || '').toLowerCase();
      const description = (task.description || '').toLowerCase();
      const owner = (task.user?.name || '').toLowerCase();
      const email = (task.user?.email || '').toLowerCase();

      const matchesSearch =
        search === '' ||
        title.includes(search) ||
        description.includes(search) ||
        (this.isAdmin && (
          owner.includes(search) ||
          email.includes(search)
        ));

      let matchesStatus = false;

      if (this.activeFilter === 'All') {
        matchesStatus = !task.disabled;
      } else if (this.activeFilter === 'Disabled') {
        matchesStatus = task.disabled;
      } else {
        matchesStatus =
          !task.disabled && task.status === this.activeFilter;
      }

      const matchesPriority =
        this.selectedPriority === 'All Priorities' ||
        task.priority === this.selectedPriority;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }

  // OPEN NEW TASK
  openNewTask(): void {
    if (!this.currentUserId) {
      alert('Unable to identify your account. Please log in again.');
      return;
    }

    this.newTask = this.emptyTask();
    this.editingTaskId = null;
    this.showTaskForm = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  // EDIT TASK
  editTask(task: Task): void {
    if (!this.ownsTask(task) || task.disabled) {
      alert('You are not allowed to edit this task.');
      return;
    }

    this.newTask = { ...task };
    this.editingTaskId = task.id;
    this.showTaskForm = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  // CREATE OR UPDATE TASK
  saveTask(): void {
    if (!this.currentUserId) {
      alert('Unable to identify your account. Please log in again.');
      return;
    }

    if (!this.newTask.title.trim()) {
      alert('Please enter a task title.');
      return;
    }

    const taskData: Partial<Task> = {
      title: this.newTask.title.trim(),
      description: this.newTask.description,
      priority: this.newTask.priority,
      dueDate: this.newTask.dueDate,
      assignedTo: this.newTask.assignedTo,
      status: this.newTask.status,
      disabled: this.newTask.disabled
    };

    if (this.editingTaskId !== null) {
      const existingTask = this.tasks.find(
        task =>
          task.id === this.editingTaskId &&
          this.ownsTask(task) &&
          !task.disabled
      );

      if (!existingTask) {
        alert('Task not found or unavailable for editing.');
        return;
      }

      this.taskService.updateTask(this.editingTaskId, taskData).subscribe({
        next: (updated: Task) => {
          this.tasks = this.tasks.map(task =>
            task.id === updated.id ? updated : task
          );

          this.successMessage = 'Task updated successfully!';
          this.closeTaskForm();
          this.cdr.detectChanges();
        },
        error: (error: any) => {
          console.error('Update task failed:', error);
          this.errorMessage = 'Failed to update task.';
        }
      });

    } else {
      this.taskService.createTask(taskData).subscribe({
        next: (created: Task) => {
          this.tasks = [created, ...this.tasks];

          this.successMessage = 'Task created successfully!';
          this.closeTaskForm();
          this.cdr.detectChanges();
        },
        error: (error: any) => {
          console.error('Create task failed:', error);
          this.errorMessage = 'Failed to create task.';
        }
      });
    }
  }

  // CLOSE FORM
  closeTaskForm(): void {
    this.showTaskForm = false;
    this.editingTaskId = null;
    this.newTask = this.emptyTask();
  }

  // MARK DONE / REOPEN
  toggleStatus(task: Task): void {
    if (!this.ownsTask(task) || task.disabled) {
      alert('You are not allowed to change this task.');
      return;
    }

    const newStatus =
      task.status === 'Pending' ? 'Done' : 'Pending';

    this.taskService.updateTask(task.id, {
      status: newStatus
    }).subscribe({
      next: (updated: Task) => {
        this.tasks = this.tasks.map(item =>
          item.id === updated.id ? updated : item
        );

        this.successMessage = updated.status === 'Done'
          ? 'Task marked as done!'
          : 'Task reopened successfully!';

        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Update status failed:', error);
        this.errorMessage = 'Failed to update task status.';
      }
    });
  }

  // DISABLE TASK
  disableTask(task: Task): void {
    if (!this.ownsTask(task) || task.disabled) {
      alert('You are not allowed to disable this task.');
      return;
    }

    if (confirm(`Are you sure you want to disable "${task.title}"?`)) {
      this.taskService.updateTask(task.id, {
        disabled: true
      }).subscribe({
        next: (updated: Task) => {
          this.tasks = this.tasks.map(item =>
            item.id === updated.id ? updated : item
          );

          this.successMessage = 'Task disabled successfully!';
          this.cdr.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Failed to disable task.';
        }
      });
    }
  }

  // REMOVE TASK
  removeTask(task: Task): void {
    if (!this.ownsTask(task)) {
      alert('You are not allowed to delete this task.');
      return;
    }

    if (confirm(`Are you sure you want to permanently remove "${task.title}"?`)) {
      this.taskService.deleteTask(task.id).subscribe({
        next: () => {
          this.tasks = this.tasks.filter(item => item.id !== task.id);
          this.successMessage = 'Task removed successfully!';
          this.cdr.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Failed to remove task.';
        }
      });
    }
  }

  // REFRESH TASKS
  refreshTasks(): void {
    this.searchText = '';
    this.activeFilter = 'All';
    this.selectedPriority = 'All Priorities';
    this.successMessage = '';

    this.loadTasks();
  }

  // AI TASK SUMMARY
  summarizeTasks(): void {
    const active = this.filteredOwnedTasks.filter(task => !task.disabled);

    if (active.length === 0) {
      this.showSummary = false;
      return;
    }

    this.currentSummaryTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    const pending = active.filter(
      task => task.status === 'Pending'
    ).length;

    const done = active.filter(
      task => task.status === 'Done'
    ).length;

    const highPriority = active.filter(
      task => task.priority === 'High'
    ).length;

    const now = new Date();

    const today =
      now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');

    const overdue = active.filter(
      task =>
        task.status === 'Pending' &&
        !!task.dueDate &&
        task.dueDate < today
    ).length;

    const dueToday = active.filter(
      task =>
        task.status === 'Pending' &&
        task.dueDate === today
    ).length;

    this.summaryText =
      `You currently have ${active.length} active tasks. ` +
      `${pending} tasks are pending, while ${done} tasks have been completed. ` +
      `${highPriority} tasks are marked as high priority. ` +
      `${overdue} pending tasks are overdue, and ${dueToday} are due today. ` +
      (
        overdue > 0
          ? 'You should focus on your overdue tasks first to avoid further delays.'
          : pending > 0
            ? 'Continue working on your pending tasks and prioritize the most important ones.'
            : 'Great work! All your active tasks have been completed.'
      );

    this.showSummary = true;
  }

  // LOGOUT
  logout(): void {
    if (confirm('Are you sure you want to logout?')) {
      this.authService.logout();
    }
  }
}
