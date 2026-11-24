import {
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  subDays,
  subMonths,
} from 'date-fns';
import type {
  Category,
  DashboardStats,
  Task,
  TaskFilterState,
  TaskPriority,
} from '../types';

export function getGreetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getTodayIsoDate(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}

export function parseTaskDueDateTime(task: Task): Date | null {
  if (!task.due_date) return null;
  if (task.due_time) {
    const cleanTime = task.due_time.slice(0, 5);
    const parsed = new Date(`${task.due_date}T${cleanTime}:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  // End of due_date day if no time specified
  const parsedDay = new Date(`${task.due_date}T23:59:59`);
  return Number.isNaN(parsedDay.getTime()) ? null : parsedDay;
}

export function isTaskOverdue(task: Task, now: Date = new Date()): boolean {
  if (task.status === 'completed' || !task.due_date) return false;
  if (task.due_time) {
    const dueDt = parseTaskDueDateTime(task);
    return dueDt ? isBefore(dueDt, now) : false;
  }
  const todayStr = getTodayIsoDate(now);
  return task.due_date < todayStr;
}

export function isTaskDueToday(task: Task, now: Date = new Date()): boolean {
  if (!task.due_date) return false;
  return task.due_date === getTodayIsoDate(now);
}

export function isTaskUpcoming(task: Task, now: Date = new Date()): boolean {
  if (task.status === 'completed' || !task.due_date) return false;
  const todayStr = getTodayIsoDate(now);
  if (task.due_date > todayStr) return true;
  if (task.due_date === todayStr && task.due_time) {
    const dueDt = parseTaskDueDateTime(task);
    return dueDt ? isAfter(dueDt, now) : false;
  }
  return false;
}

export function computeDashboardStats(
  tasks: Task[],
  now: Date = new Date()
): DashboardStats {
  const total = tasks.length;
  let completed = 0;
  let pending = 0;
  let inProgress = 0;
  let overdue = 0;
  let completedThisMonth = 0;
  let completedToday = 0;

  for (const task of tasks) {
    if (task.status === 'completed') {
      completed += 1;
      if (task.completed_at) {
        const compDate = parseISO(task.completed_at);
        if (!Number.isNaN(compDate.getTime())) {
          if (isSameMonth(compDate, now)) completedThisMonth += 1;
          if (isSameDay(compDate, now)) completedToday += 1;
        }
      }
    } else {
      pending += 1;
      if (task.status === 'in_progress') {
        inProgress += 1;
      }
      if (isTaskOverdue(task, now)) {
        overdue += 1;
      }
    }
  }

  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    pending,
    inProgress,
    overdue,
    completionRate,
    completedThisMonth,
    completedToday,
  };
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function filterAndSortTasks(
  tasks: Task[],
  categories: Category[],
  state: TaskFilterState,
  now: Date = new Date()
): Task[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));
  const query = state.search.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    // Filter tab matching
    switch (state.filter) {
      case 'today':
        if (!isTaskDueToday(task, now)) return false;
        break;
      case 'upcoming':
        if (!isTaskUpcoming(task, now)) return false;
        break;
      case 'overdue':
        if (!isTaskOverdue(task, now)) return false;
        break;
      case 'completed':
        if (task.status !== 'completed') return false;
        break;
      case 'pending':
        if (task.status !== 'pending') return false;
        break;
      case 'in_progress':
        if (task.status !== 'in_progress') return false;
        break;
      case 'high_priority':
        if (task.priority !== 'high') return false;
        break;
      case 'category':
        if (state.categoryId && task.category_id !== state.categoryId) return false;
        break;
      case 'all':
      default:
        break;
    }

    // Secondary category filter when browsing another tab
    if (
      state.filter !== 'category' &&
      state.categoryId &&
      task.category_id !== state.categoryId
    ) {
      return false;
    }

    // Search matching across title, description, category name, and tags
    if (query.length > 0) {
      const catName = task.category_id ? categoryMap.get(task.category_id) ?? '' : '';
      const matchesTitle = task.title.toLowerCase().includes(query);
      const matchesDesc = (task.description || '').toLowerCase().includes(query);
      const matchesCat = catName.includes(query);
      const matchesTags = (task.tags || []).some((t) =>
        t.toLowerCase().includes(query)
      );
      if (!matchesTitle && !matchesDesc && !matchesCat && !matchesTags) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (state.sort) {
      case 'due_asc': {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        const cmp = a.due_date.localeCompare(b.due_date);
        if (cmp !== 0) return cmp;
        return (a.due_time || '23:59').localeCompare(b.due_time || '23:59');
      }
      case 'due_desc': {
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return b.due_date.localeCompare(a.due_date);
      }
      case 'priority': {
        const diff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (diff !== 0) return diff;
        return b.created_at.localeCompare(a.created_at);
      }
      case 'alpha':
        return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      case 'created_desc':
      default:
        return b.created_at.localeCompare(a.created_at);
    }
  });

  return sorted;
}

export interface WeeklySeriesPoint {
  day: string;
  date: string;
  completed: number;
  created: number;
}

export interface MonthlySeriesPoint {
  month: string;
  completed: number;
  total: number;
}

export interface DistributionPoint {
  name: string;
  count: number;
  completed: number;
  color: string;
}

export interface AnalyticsSummary {
  stats: DashboardStats;
  weeklySeries: WeeklySeriesPoint[];
  dailySeries: WeeklySeriesPoint[];
  monthlySeries: MonthlySeriesPoint[];
  categoryDistribution: DistributionPoint[];
  priorityDistribution: DistributionPoint[];
  mostProductiveDay: { label: string; count: number } | null;
}

export function computeAnalyticsData(
  tasks: Task[],
  categories: Category[],
  now: Date = new Date()
): AnalyticsSummary {
  const stats = computeDashboardStats(tasks, now);
  const todayStart = startOfDay(now);

  // Last 7 days (weekly overview)
  const weeklySeries: WeeklySeriesPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = subDays(todayStart, i);
    const iso = format(d, 'yyyy-MM-dd');
    const completed = tasks.filter(
      (t) =>
        t.status === 'completed' &&
        t.completed_at &&
        format(parseISO(t.completed_at), 'yyyy-MM-dd') === iso
    ).length;
    const created = tasks.filter(
      (t) => format(parseISO(t.created_at), 'yyyy-MM-dd') === iso
    ).length;
    weeklySeries.push({
      day: format(d, 'EEE'),
      date: format(d, 'MMM d'),
      completed,
      created,
    });
  }

  // Last 14 days (daily productivity)
  const dailySeries: WeeklySeriesPoint[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = subDays(todayStart, i);
    const iso = format(d, 'yyyy-MM-dd');
    const completed = tasks.filter(
      (t) =>
        t.status === 'completed' &&
        t.completed_at &&
        format(parseISO(t.completed_at), 'yyyy-MM-dd') === iso
    ).length;
    const created = tasks.filter(
      (t) => format(parseISO(t.created_at), 'yyyy-MM-dd') === iso
    ).length;
    dailySeries.push({
      day: format(d, 'MMM d'),
      date: iso,
      completed,
      created,
    });
  }

  // Last 6 months (monthly productivity)
  const monthlySeries: MonthlySeriesPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const m = subMonths(todayStart, i);
    const completed = tasks.filter((t) => {
      if (t.status !== 'completed' || !t.completed_at) return false;
      const d = parseISO(t.completed_at);
      return !Number.isNaN(d.getTime()) && isSameMonth(d, m);
    }).length;
    const total = tasks.filter((t) => {
      const d = parseISO(t.created_at);
      return !Number.isNaN(d.getTime()) && isSameMonth(d, m);
    }).length;
    monthlySeries.push({
      month: format(m, 'MMM'),
      completed,
      total,
    });
  }

  // Category distribution
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const catCounts = new Map<string, { name: string; count: number; completed: number; color: string }>();

  for (const cat of categories) {
    catCounts.set(cat.id, {
      name: cat.name,
      count: 0,
      completed: 0,
      color: cat.color,
    });
  }

  let uncategorizedCount = 0;
  let uncategorizedCompleted = 0;

  for (const task of tasks) {
    if (task.category_id && catMap.has(task.category_id)) {
      const entry = catCounts.get(task.category_id)!;
      entry.count += 1;
      if (task.status === 'completed') entry.completed += 1;
    } else {
      uncategorizedCount += 1;
      if (task.status === 'completed') uncategorizedCompleted += 1;
    }
  }

  const categoryDistribution: DistributionPoint[] = Array.from(catCounts.values()).filter(
    (c) => c.count > 0
  );
  if (uncategorizedCount > 0) {
    categoryDistribution.push({
      name: 'Uncategorized',
      count: uncategorizedCount,
      completed: uncategorizedCompleted,
      color: '#94A3B8',
    });
  }

  // Priority distribution
  const priorityMeta: Array<{ key: TaskPriority; label: string; color: string }> = [
    { key: 'high', label: 'High', color: '#DC2626' },
    { key: 'medium', label: 'Medium', color: '#D97706' },
    { key: 'low', label: 'Low', color: '#16A34A' },
  ];

  const priorityDistribution: DistributionPoint[] = priorityMeta.map((p) => {
    const matching = tasks.filter((t) => t.priority === p.key);
    return {
      name: p.label,
      count: matching.length,
      completed: matching.filter((t) => t.status === 'completed').length,
      color: p.color,
    };
  });

  // Most productive day of week across completed tasks
  const weekdayTotals = new Map<string, number>();
  for (const task of tasks) {
    if (task.status === 'completed' && task.completed_at) {
      const d = parseISO(task.completed_at);
      if (!Number.isNaN(d.getTime())) {
        const dayName = format(d, 'EEEE');
        weekdayTotals.set(dayName, (weekdayTotals.get(dayName) ?? 0) + 1);
      }
    }
  }

  let mostProductiveDay: { label: string; count: number } | null = null;
  for (const [label, count] of weekdayTotals.entries()) {
    if (!mostProductiveDay || count > mostProductiveDay.count) {
      mostProductiveDay = { label, count };
    }
  }

  return {
    stats,
    weeklySeries,
    dailySeries,
    monthlySeries,
    categoryDistribution,
    priorityDistribution,
    mostProductiveDay,
  };
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function validateTaskTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Task title is required.';
  if (trimmed.length > 200) return 'Task title must be 200 characters or fewer.';
  return null;
}
