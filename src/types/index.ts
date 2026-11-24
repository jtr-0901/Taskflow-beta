export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type ThemePreference = 'light' | 'dark' | 'system';

export type TaskFilterType =
  | 'all'
  | 'today'
  | 'upcoming'
  | 'overdue'
  | 'completed'
  | 'pending'
  | 'in_progress'
  | 'high_priority'
  | 'category';

export type TaskSortType =
  | 'due_asc'
  | 'due_desc'
  | 'priority'
  | 'created_desc'
  | 'alpha';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  theme: ThemePreference;
  notify_upcoming: boolean;
  notify_overdue: boolean;
  notify_email_reminders: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category_id: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  tags: string[];
  due_date: string | null; // YYYY-MM-DD
  due_time: string | null; // HH:mm or HH:mm:ss
  reminder_at: string | null; // ISO timestamp
  reminder_sent?: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title: string;
  description?: string;
  category_id: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  tags?: string[];
  due_date: string | null;
  due_time?: string | null;
  reminder_at?: string | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  task_id: string | null;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'reminder';
  is_read: boolean;
  created_at: string;
}

export interface DashboardStats {
  total: number;
  completed: number;
  pending: number;
  inProgress: number;
  overdue: number;
  completionRate: number;
  completedThisMonth: number;
  completedToday: number;
}

export interface TaskFilterState {
  filter: TaskFilterType;
  categoryId: string | null;
  sort: TaskSortType;
  search: string;
}

export type AppRoute = 'dashboard' | 'tasks' | 'calendar' | 'analytics' | 'settings';
