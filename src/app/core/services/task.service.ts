import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Task {
  id: number;
  userId?: number;
  ownerId?: string;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  dueDate: string;
  assignedTo: string;
  status: 'Pending' | 'Done';
  disabled: boolean;
  user?: {
    id: number;
    name: string;
    email: string;
  };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/tasks`;

  getTasks(): Observable<Task[]> {
    return this.http.get<ApiResponse<Task[]>>(this.apiUrl).pipe(
      map(response => response.data ?? [])
    );
  }

  createTask(task: Partial<Task>): Observable<Task> {
    return this.http.post<ApiResponse<Task>>(this.apiUrl, {
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate,
      assignedTo: task.assignedTo
    }).pipe(
      map(response => {
        if (!response.data) {
          throw new Error('Task creation returned no data.');
        }
        return response.data;
      })
    );
  }

  updateTask(id: number, task: Partial<Task>): Observable<Task> {
    return this.http.put<ApiResponse<Task>>(
      `${this.apiUrl}/${id}`,
      {
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate,
        assignedTo: task.assignedTo,
        status: task.status,
        disabled: task.disabled
      }
    ).pipe(
      map(response => {
        if (!response.data) {
          throw new Error('Task update returned no data.');
        }
        return response.data;
      })
    );
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
